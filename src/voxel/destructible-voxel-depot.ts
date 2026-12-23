import {
  Color3,
  Mesh,
  Scene,
  StandardMaterial,
  Vector3,
  VertexData,
} from "@babylonjs/core";

type MaterialKey = "foundation" | "masonry" | "masonryAlt" | "steel" | "roof" | "cargo" | "timber" | "glass";
type Cell = { x: number; y: number; z: number; hp: number; material: MaterialKey };
type FallingChunk = { mesh: Mesh; velocity: Vector3; spin: Vector3; life: number };

const key = (x: number, y: number, z: number) => `${x},${y},${z}`;
const directions = [
  { x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 }, { x: 0, y: -1, z: 0 },
  { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: -1 },
];

const faces = [
  { n: [1, 0, 0], v: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]] },
  { n: [-1, 0, 0], v: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]] },
  { n: [0, 1, 0], v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { n: [0, -1, 0], v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], v: [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]] },
  { n: [0, 0, -1], v: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]] },
] as const;

const colors: Record<MaterialKey, Color3> = {
  foundation: new Color3(0.38, 0.34, 0.29),
  masonry: new Color3(0.56, 0.29, 0.21),
  masonryAlt: new Color3(0.48, 0.25, 0.19),
  steel: new Color3(0.29, 0.31, 0.31),
  roof: new Color3(0.19, 0.20, 0.21),
  cargo: new Color3(0.48, 0.25, 0.13),
  timber: new Color3(0.36, 0.22, 0.13),
  glass: new Color3(0.22, 0.43, 0.48),
};

export function createDestructibleVoxelDepot(scene: Scene, center: Vector3) {
  // 16 cm cells: a 7.2 x 5.76 x 4.64 m warehouse, not metre-sized cubes.
  const latticeSpacing = 2.5;
  const refinement = 16;
  const pitch = latticeSpacing / refinement;
  const width = 45;
  const depth = 36;
  const wallTop = 26;
  const cells = new Map<string, Cell>();
  const staticMeshes: Mesh[] = [];
  const falling: FallingChunk[] = [];
  const materials = new Map<MaterialKey, StandardMaterial>();

  const materialEntries: Array<[MaterialKey, Color3]> = [
    ["foundation", colors.foundation], ["masonry", colors.masonry],
    ["masonryAlt", colors.masonryAlt], ["steel", colors.steel], ["roof", colors.roof],
    ["cargo", colors.cargo], ["timber", colors.timber], ["glass", colors.glass],
  ];
  for (const [name, color] of materialEntries) {
    const material = new StandardMaterial(`voxel-depot-${name}`, scene);
    material.diffuseColor = Color3.White();
    material.specularColor = new Color3(0.12, 0.11, 0.1);
    material.specularPower = name === "glass" ? 96 : 24;
    if (name === "glass") { material.alpha = 0.42; material.backFaceCulling = false; }
    materials.set(name, material);
  }
  const rubbleMaterial = new StandardMaterial("voxel-depot-rubble", scene);
  rubbleMaterial.diffuseColor = new Color3(0.78, 0.72, 0.62);
  rubbleMaterial.specularColor = new Color3(0.05, 0.05, 0.05);

  const add = (x: number, y: number, z: number, material: MaterialKey, hp = 1) => {
    const cell = { x, y, z, material, hp };
    cells.set(key(x, y, z), cell);
  };

  // A connected foundation slab carries the floor; walls and roof are separate
  // structural courses. The four steel corner piers and two inner piers carry
  // the roof until their load paths are severed.
  for (let x = 0; x < width; x++) {
    for (let z = 0; z < depth; z++) add(x, 0, z, "foundation", 3);
  }
  for (let y = 1; y <= wallTop; y++) {
    for (let x = 0; x < width; x++) {
      for (let z = 0; z < depth; z++) {
        const boundary = x === 0 || x === width - 1 || z === 0 || z === depth - 1;
        if (!boundary) continue;
        // Wide loading door and two high windows make the building traversable.
        const frontDoor = z === 0 && x >= 19 && x <= 25 && y <= 14;
        const frontWindow = z === 0 && x >= 6 && x <= 12 && y >= 9 && y <= 12;
        const sideWindow = x === width - 1 && z >= 14 && z <= 21 && y >= 9 && y <= 12;
        if (frontDoor) continue;
        if (frontWindow || sideWindow) { add(x, y, z, "glass", 0.7); continue; }

        const pier = (x <= 1 || x >= width - 2) && (z <= 1 || z >= depth - 2);
        const innerPier = ((x === 14 || x === 30) && z <= 1) || ((x === 22 || x === 23) && z >= depth - 2);
        const variedBrick = ((x * 17 + y * 13 + z * 7) % 11) === 0;
        const material: MaterialKey = pier || innerPier ? "steel" : y <= 2 ? "foundation" : variedBrick ? "masonryAlt" : "masonry";
        add(x, y, z, material, material === "steel" ? 3.2 : material === "foundation" ? 3 : 2);
      }
    }
  }
  // Interior stock racks, pallet stacks and a small dispatch cage make the
  // warehouse a place to explore, not a hollow destructible shell.
  for (const rackZ of [7, 17, 27]) {
    for (const rackX of [4, 34]) {
      for (let y = 1; y <= 10; y++) {
        for (const dx of [0, 7]) for (const dz of [0, 2]) add(rackX + dx, y, rackZ + dz, "steel", 2.4);
      }
      for (const shelfY of [4, 8]) {
        for (let x = rackX; x <= rackX + 7; x++) for (let z = rackZ; z <= rackZ + 2; z++) add(x, shelfY, z, "steel", 2.1);
      }
      for (let x = rackX + 1; x <= rackX + 3; x++) {
        for (let y = 1; y <= 3; y++) for (let z = rackZ; z <= rackZ + 1; z++) add(x, y, z, "cargo", 0.9);
      }
      for (let x = rackX + 4; x <= rackX + 6; x++) {
        for (let y = 5; y <= 7; y++) for (let z = rackZ + 1; z <= rackZ + 2; z++) add(x, y, z, "cargo", 0.9);
      }
      for (let x = rackX + 1; x <= rackX + 6; x++) add(x, 1, rackZ + 1, "timber", 1.4);
    }
  }
  // Dispatch cage at the rear: a walk-through opening, voxel desk and stacked
  // records. Its thin partitions can be broken independently of the shell.
  for (let y = 1; y <= 11; y++) {
    for (let x = 17; x <= 27; x++) {
      if (x === 21 || x === 22) continue;
      add(x, y, 31, "timber", 1.5);
    }
    for (let z = 31; z <= 35; z++) {
      add(17, y, z, "timber", 1.5);
      add(27, y, z, "timber", 1.5);
    }
  }
  for (let x = 19; x <= 25; x++) for (let z = 32; z <= 34; z++) add(x, 1, z, "timber", 1.3);
  for (let x = 20; x <= 24; x++) for (let y = 2; y <= 4; y++) add(x, y, 33, "cargo", 0.8);

  // Roof joists on a regular 1.2 m spacing, then a thin voxel roof skin.
  for (let x = 0; x < width; x++) {
    for (let z = 0; z < depth; z++) {
      if (x % 7 === 0 || z % 7 === 0 || x === 0 || x === width - 1 || z === 0 || z === depth - 1) {
        add(x, wallTop + 1, z, "steel", 3);
      }
      add(x, wallTop + 2, z, "roof", 1);
    }
  }

  const worldPosition = (cell: Cell) => new Vector3(
    center.x + (cell.x - (width - 1) / 2) * pitch,
    (cell.y + 0.5) * pitch,
    center.z + (cell.z - (depth - 1) / 2) * pitch,
  );

  function geometryFor(list: Cell[], origin = Vector3.Zero(), vertexColors = false) {
    const positions: number[] = [];
    const normals: number[] = [];
    const indices: number[] = [];
    const colorData: number[] = [];
    const localSet = new Set(list.map((cell) => key(cell.x, cell.y, cell.z)));
    for (const cell of list) {
      const base = worldPosition(cell).subtract(origin);
      for (const face of faces) {
        const d = face.n;
        if (localSet.has(key(cell.x + d[0], cell.y + d[1], cell.z + d[2]))) continue;
        const start = positions.length / 3;
        const bevelWidth = 0.14;
        const bevelDepth = pitch * 0.10;
        const faceCenter = [0, 1, 2].map((axis) =>
          base.asArray()[axis] + face.v.reduce((sum, vertex) => sum + vertex[axis], 0) * pitch / 4 - pitch / 2
        );
        for (const v of face.v) {
          const outer = [
            base.x + v[0] * pitch - pitch / 2,
            base.y + v[1] * pitch - pitch / 2,
            base.z + v[2] * pitch - pitch / 2,
          ];
          const inner = outer.map((value, axis) =>
            value + (faceCenter[axis] - value) * bevelWidth - d[axis] * bevelDepth
          );
          positions.push(...outer, ...inner);
          if (vertexColors) {
            const c = colors[cell.material];
            const variation = 0.88 + (((cell.x * 17 + cell.y * 13 + cell.z * 7) % 13) / 12) * 0.18;
            colorData.push(c.r * variation, c.g * variation, c.b * variation, 1, c.r * variation, c.g * variation, c.b * variation, 1);
          }
        }
        // A recessed centre and triangulated chamfer ring give each exposed
        // voxel a bevelled masonry edge instead of a raw Minecraft cube.
        indices.push(start + 1, start + 3, start + 5, start + 1, start + 5, start + 7);
        for (let edge = 0; edge < 4; edge++) {
          const next = (edge + 1) % 4;
          const outerA = start + edge * 2;
          const innerA = outerA + 1;
          const outerB = start + next * 2;
          const innerB = outerB + 1;
          indices.push(outerA, outerB, innerB, outerA, innerB, innerA);
        }
      }
    }
    const data = new VertexData();
    data.positions = positions;
    data.indices = indices;
    VertexData.ComputeNormals(positions, indices, normals);
    data.normals = normals;
    if (vertexColors) data.colors = colorData;
    return data;
  }

  function rebuild() {
    for (const mesh of staticMeshes) mesh.dispose();
    staticMeshes.length = 0;
    for (const materialKey of ["foundation", "masonry", "masonryAlt", "steel", "roof", "cargo", "timber", "glass"] as MaterialKey[]) {
      const group = [...cells.values()].filter((cell) => cell.material === materialKey);
      if (!group.length) continue;
      const mesh = new Mesh(`voxel-depot-chunk-${materialKey}`, scene);
      geometryFor(group, Vector3.Zero(), true).applyToMesh(mesh, true);
      mesh.material = materials.get(materialKey)!;
      mesh.useVertexColors = true;
      mesh.isPickable = true;
      mesh.checkCollisions = true;
      mesh.metadata = {
        worldObjectId: "pimpala.booty-bay.rival-depot",
        objectType: "destructible-voxel-structure",
        material: materialKey,
        voxelPitch: pitch,
        latticeSpacing,
        refinement,
        cellCount: group.length,
      };
      staticMeshes.push(mesh);
    }
  }

  function components() {
    // Load is carried upward through vertical columns. Steel beams can bridge
    // laterally, but masonry cannot magically transfer load across a severed
    // base course. This lets a cut section of wall and its roof bay fall while
    // adjacent supported bays remain standing.
    const supported = new Set<string>();
    const queue: Cell[] = [];
    for (const cell of cells.values()) {
      if (cell.y !== 1) continue;
      const below = key(cell.x, 0, cell.z);
      if (!cells.has(below)) continue;
      const id = key(cell.x, cell.y, cell.z);
      supported.add(id);
      queue.push(cell);
    }
    for (let i = 0; i < queue.length; i++) {
      const cell = queue[i];
      const aboveId = key(cell.x, cell.y + 1, cell.z);
      const above = cells.get(aboveId);
      if (above && !supported.has(aboveId)) {
        supported.add(aboveId);
        queue.push(above);
      }
      if (cell.material === "steel") {
        for (const d of directions) {
          if (d.y !== 0) continue;
          const nextId = key(cell.x + d.x, cell.y, cell.z + d.z);
          const next = cells.get(nextId);
          if (next?.material === "steel" && !supported.has(nextId)) {
            supported.add(nextId);
            queue.push(next);
          }
        }
      }
    }

    const unsupported = new Set<string>();
    for (const [id, cell] of cells) if (cell.y > 0 && !supported.has(id)) unsupported.add(id);
    const visited = new Set<string>();
    const result: Cell[][] = [];
    for (const id of unsupported) {
      if (visited.has(id)) continue;
      const first = cells.get(id);
      if (!first) continue;
      const queueCells = [first];
      const group: Cell[] = [];
      visited.add(id);
      for (let i = 0; i < queueCells.length; i++) {
        const cell = queueCells[i];
        group.push(cell);
        for (const d of directions) {
          const nextId = key(cell.x + d.x, cell.y + d.y, cell.z + d.z);
          if (!unsupported.has(nextId) || visited.has(nextId)) continue;
          const next = cells.get(nextId);
          if (!next) continue;
          visited.add(nextId);
          queueCells.push(next);
        }
      }
      result.push(group);
    }
    return result;
  }

  function detachUnsupported() {
    const unsupported = components();
    let collapsed = 0;
    for (const group of unsupported) {
      if (group.length < 4) {
        for (const cell of group) cells.delete(key(cell.x, cell.y, cell.z));
        collapsed += group.length;
        continue;
      }
      if (falling.length >= 24) { falling[0].mesh.dispose(); falling.shift(); }
      const origin = worldPosition(group[0]);
      const mesh = new Mesh("falling voxel structure", scene);
      geometryFor(group, origin, true).applyToMesh(mesh, true);
      mesh.material = rubbleMaterial;
      mesh.useVertexColors = true;
      mesh.position.copyFrom(origin);
      mesh.isPickable = false;
      mesh.metadata = { worldObjectId: "pimpala.booty-bay.depot-rubble", objectType: "falling-voxel-assembly", cellCount: group.length };
      for (const cell of group) cells.delete(key(cell.x, cell.y, cell.z));
      falling.push({
        mesh,
        velocity: new Vector3((Math.random() - 0.5) * 1.5, 0.2, (Math.random() - 0.5) * 1.5),
        spin: new Vector3((Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9),
        life: 9,
      });
      collapsed += group.length;
    }
    return collapsed;
  }

  function damageSphere(origin: Vector3, radius = 2.4, strength = 2.8) {
    let removed = 0;
    for (const cell of [...cells.values()]) {
      if (cell.y === 0) continue;
      const distance = Vector3.Distance(worldPosition(cell), origin);
      if (distance >= radius) continue;
      cell.hp -= strength * (1 - distance / radius);
      if (cell.hp <= 0) {
        cells.delete(key(cell.x, cell.y, cell.z));
        removed++;
      }
    }
    if (!removed) return { removed: 0, collapsed: 0 };
    const collapsed = detachUnsupported();
    rebuild();
    return { removed, collapsed };
  }

  function damageFront(origin: Vector3, forward: Vector3, range = 4.8, halfWidth = 2.1) {
    const direction = forward.clone();
    direction.y = 0;
    direction.normalize();
    const candidates = [...cells.values()].map((cell) => {
      const position = worldPosition(cell);
      const delta = position.subtract(origin);
      const ahead = Vector3.Dot(delta, direction);
      const lateral = Math.abs(delta.x * direction.z - delta.z * direction.x);
      return { cell, position, ahead, lateral, distance: delta.length() };
    }).filter((entry) =>
      entry.ahead > 1.55 && entry.ahead < range &&
      entry.lateral < halfWidth &&
      entry.position.y > 0.12 && entry.position.y < 1.85
    ).sort((a, b) => a.distance - b.distance).slice(0, 14);

    let removed = 0;
    for (const { cell } of candidates) {
      cell.hp -= cell.material === "steel" ? 0.8 : 1;
      if (cell.hp <= 0) {
        cells.delete(key(cell.x, cell.y, cell.z));
        removed++;
      }
    }
    if (removed) {
      const collapsed = detachUnsupported();
      rebuild();
      return { removed, collapsed };
    }
    return { removed: 0, collapsed: 0 };
  }

  function update(dt: number) {
    for (let i = falling.length - 1; i >= 0; i--) {
      const item = falling[i];
      item.life -= dt;
      item.velocity.y -= 12.5 * dt;
      item.mesh.position.addInPlace(item.velocity.scale(dt));
      item.mesh.rotation.x += item.spin.x * dt;
      item.mesh.rotation.y += item.spin.y * dt;
      item.mesh.rotation.z += item.spin.z * dt;
      if (item.mesh.position.y < 0.08) {
        item.mesh.position.y = 0.08;
        item.velocity.y *= -0.18;
        item.velocity.x *= 0.68;
        item.velocity.z *= 0.68;
        item.spin.scaleInPlace(0.55);
      }
      if (item.life <= 0) {
        item.mesh.dispose();
        falling.splice(i, 1);
      }
    }
  }

  rebuild();

  // Right-click (or long-press on touch) resolves the actual voxel under the
  // pointer and reports its live material, durability and structural role.
  const inspectPanel = document.createElement("aside");
  inspectPanel.setAttribute("aria-live", "polite");
  Object.assign(inspectPanel.style, {
    position: "fixed", right: "18px", bottom: "18px", zIndex: "40",
    minWidth: "220px", maxWidth: "min(320px, calc(100vw - 36px))",
    padding: "11px 13px", display: "none", pointerEvents: "none",
    border: "1px solid rgba(220,174,112,.65)", borderRadius: "7px",
    background: "rgba(25,20,24,.94)", color: "#f5e4ca",
    font: "11px/1.55 ui-monospace,monospace", whiteSpace: "pre-line",
    boxShadow: "0 8px 28px rgba(0,0,0,.4)",
  });
  document.body.appendChild(inspectPanel);
  const canvas = scene.getEngine().getRenderingCanvas();
  const inspectVoxel = (event: MouseEvent | PointerEvent) => {
    event.preventDefault();
    const pick = scene.pick(scene.pointerX, scene.pointerY, (mesh) => mesh instanceof Mesh && staticMeshes.includes(mesh));
    if (!pick?.hit || !pick.pickedPoint) return;
    const normal = pick.getNormal(true) ?? Vector3.Zero();
    const point = pick.pickedPoint.subtract(normal.scale(0.025));
    const x = Math.floor((point.x - center.x) / pitch + width / 2);
    const y = Math.floor(point.y / pitch);
    const z = Math.floor((point.z - center.z) / pitch + depth / 2);
    const cell = cells.get(key(x, y, z));
    inspectPanel.style.display = "block";
    inspectPanel.textContent = cell
      ? `PIMPALA / BOOTY BAY
VOXEL ${x}, ${y}, ${z}
MATERIAL  ${cell.material.toUpperCase()}
DURABILITY  ${cell.hp.toFixed(1)}
ROLE  ${cell.y === 0 ? "FOUNDATION / FLOOR" : cell.material === "steel" ? "LOAD-BEARING SUPPORT" : cell.material === "roof" ? "ROOF SKIN" : "MASONRY WALL"}
OWNER  RIVAL DISTRIBUTION
ID  depot.cell:${x},${y},${z}`
      : "PIMPALA / BOOTY BAY\nSurface hit; voxel cell no longer present.";
  };
  let touchInspectTimer: number | undefined;
  let touchInspectStart: { x: number; y: number } | undefined;
  const cancelTouchInspect = () => {
    if (touchInspectTimer !== undefined) window.clearTimeout(touchInspectTimer);
    touchInspectTimer = undefined;
    touchInspectStart = undefined;
  };
  const onTouchInspectDown = (event: PointerEvent) => {
    if (event.pointerType !== "touch") return;
    cancelTouchInspect();
    touchInspectStart = { x: event.clientX, y: event.clientY };
    touchInspectTimer = window.setTimeout(() => inspectVoxel(event), 560);
  };
  const onTouchInspectMove = (event: PointerEvent) => {
    if (!touchInspectStart) return;
    if (Math.hypot(event.clientX - touchInspectStart.x, event.clientY - touchInspectStart.y) > 12) cancelTouchInspect();
  };
  canvas?.addEventListener("contextmenu", inspectVoxel);
  canvas?.addEventListener("pointerdown", onTouchInspectDown);
  canvas?.addEventListener("pointermove", onTouchInspectMove);
  canvas?.addEventListener("pointerup", cancelTouchInspect);
  canvas?.addEventListener("pointercancel", cancelTouchInspect);

  return {
    damageFront,
    damageSphere,
    update,
    getState: () => ({ remainingCells: cells.size, fallingAssemblies: falling.length, voxelPitch: pitch }),
    dispose() {
      canvas?.removeEventListener("contextmenu", inspectVoxel);
      canvas?.removeEventListener("pointerdown", onTouchInspectDown);
      canvas?.removeEventListener("pointermove", onTouchInspectMove);
      canvas?.removeEventListener("pointerup", cancelTouchInspect);
      canvas?.removeEventListener("pointercancel", cancelTouchInspect);
      cancelTouchInspect();
      inspectPanel.remove();
      for (const mesh of staticMeshes) mesh.dispose();
      for (const item of falling) item.mesh.dispose();
      for (const material of materials.values()) material.dispose();
      rubbleMaterial.dispose();
    },
  };
}

type VehicleMaterial = "orange" | "yellow" | "track" | "steel" | "glass" | "dark";
const vehicleColors: Record<VehicleMaterial, Color3> = {
  orange: new Color3(0.79, 0.31, 0.10),
  yellow: new Color3(0.98, 0.63, 0.12),
  track: new Color3(0.075, 0.08, 0.085),
  steel: new Color3(0.42, 0.46, 0.46),
  glass: new Color3(0.12, 0.31, 0.37),
  dark: new Color3(0.12, 0.13, 0.15),
};

/** A single batched, high-detail voxel mesh for the player's Killdozer. */
export function createVoxelKilldozer(scene: Scene, parent: import("@babylonjs/core").TransformNode) {
  const pitch = 0.12;
  const cells = new Map<string, { x: number; y: number; z: number; material: VehicleMaterial }>();
  const fillBox = (cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, material: VehicleMaterial) => {
    const minX = Math.floor((cx - sx / 2) / pitch), maxX = Math.ceil((cx + sx / 2) / pitch);
    const minY = Math.floor((cy - sy / 2) / pitch), maxY = Math.ceil((cy + sy / 2) / pitch);
    const minZ = Math.floor((cz - sz / 2) / pitch), maxZ = Math.ceil((cz + sz / 2) / pitch);
    for (let x = minX; x < maxX; x++) for (let y = minY; y < maxY; y++) for (let z = minZ; z < maxZ; z++) {
      cells.set(key(x, y, z), { x, y, z, material });
    }
  };

  // Main cast chassis, raised engine deck, enclosed operator cab and blade frame.
  fillBox(0, 1.0, -0.05, 2.7, 0.8, 3.25, "orange");
  fillBox(0, 1.55, 0.85, 2.35, 0.9, 1.65, "yellow");
  fillBox(-0.82, 2.08, -0.82, 0.16, 1.55, 0.16, "yellow");
  fillBox(0.82, 2.08, -0.82, 0.16, 1.55, 0.16, "yellow");
  fillBox(0, 2.05, -1.52, 1.65, 1.45, 0.14, "orange");
  fillBox(0, 2.25, -0.105, 1.42, 0.88, 0.045, "glass");
  fillBox(0, 1.55, -0.12, 1.55, 0.22, 0.48, "dark");
  fillBox(0, 2.94, -0.85, 2.05, 0.16, 1.65, "yellow");
  fillBox(-1.18, 0.95, 1.75, 0.2, 0.22, 1.75, "steel");
  fillBox(1.18, 0.95, 1.75, 0.2, 0.22, 1.75, "steel");
  fillBox(0, 0.72, 2.45, 4.0, 1.15, 0.28, "steel");
  fillBox(0, 0.15, 2.47, 4.06, 0.13, 0.34, "dark");

  // Heavy continuous tracks with individually raised grousers and exposed rollers.
  for (const side of [-1, 1]) {
    fillBox(side * 1.53, 0.82, 0, 0.56, 1.15, 3.85, "track");
    for (let tread = 0; tread < 12; tread++) {
      const z = -1.72 + tread * 0.313;
      fillBox(side * 1.55, 0.31, z, 0.64, 0.105, 0.19, "steel");
      fillBox(side * 1.55, 1.33, z, 0.64, 0.105, 0.19, "steel");
    }
    for (let roller = 0; roller < 5; roller++) {
      fillBox(side * 1.55, 0.82, -1.35 + roller * 0.67, 0.08, 0.52, 0.48, "dark");
    }
    fillBox(side * 0.72, 2.1, 0.72, 0.18, 0.7, 0.18, "dark");
    fillBox(side * 0.62, 1.78, 1.48, 0.24, 0.16, 0.32, "steel");
  }
  // Cab trim, lights, radiator grille, hydraulic rams and blade edge.
  for (let slat = 0; slat < 9; slat++) fillBox(-0.72 + slat * 0.18, 1.42, 1.69, 0.075, 0.42, 0.045, "dark");
  for (const side of [-1, 1]) {
    fillBox(side * 0.94, 1.85, 1.73, 0.18, 0.22, 0.12, "yellow");
    fillBox(side * 1.12, 1.0, 2.1, 0.12, 0.12, 0.78, "steel");
  }
  fillBox(0, 2.98, -0.85, 1.72, 0.07, 1.34, "orange");
  fillBox(0, 2.32, -0.06, 1.25, 0.08, 0.06, "dark");

  const positions: number[] = [], normals: number[] = [], indices: number[] = [], vertexColors: number[] = [];
  for (const cell of cells.values()) {
    for (const face of faces) {
      const [dx, dy, dz] = face.n;
      if (cells.has(key(cell.x + dx, cell.y + dy, cell.z + dz))) continue;
      const start = positions.length / 3;
      const color = vehicleColors[cell.material];
      const tint = 0.9 + (((cell.x * 19 + cell.y * 11 + cell.z * 5) % 9) / 8) * 0.16;
      for (const vertex of face.v) {
        positions.push((cell.x + vertex[0]) * pitch, (cell.y + vertex[1]) * pitch, (cell.z + vertex[2]) * pitch);
        vertexColors.push(color.r * tint, color.g * tint, color.b * tint, 1);
      }
      indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
    }
  }
  VertexData.ComputeNormals(positions, indices, normals);
  const data = new VertexData();
  data.positions = positions;
  data.indices = indices;
  data.normals = normals;
  data.colors = vertexColors;
  const mesh = new Mesh("12cm voxel Killdozer", scene);
  data.applyToMesh(mesh, true);
  const material = new StandardMaterial("voxel Killdozer enamel and steel", scene);
  material.diffuseColor = Color3.White();
  material.specularColor = new Color3(0.24, 0.22, 0.18);
  material.specularPower = 48;
  mesh.material = material;
  mesh.useVertexColors = true;
  mesh.parent = parent;
  mesh.isPickable = false;
  mesh.checkCollisions = false;
  mesh.metadata = { worldObjectId: "pimpala.booty-bay.killdozer", objectType: "voxel-vehicle", voxelPitch: pitch, voxelCount: cells.size };
  return mesh;
}
