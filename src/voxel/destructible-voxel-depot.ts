import {
  Color3,
  Mesh,
  Scene,
  StandardMaterial,
  Vector3,
  VertexData,
} from "@babylonjs/core";

type MaterialKey = "foundation" | "masonry" | "masonryAlt" | "steel" | "roof";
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
  ];
  for (const [name, color] of materialEntries) {
    const material = new StandardMaterial(`voxel-depot-${name}`, scene);
    material.diffuseColor = color;
    material.specularColor = new Color3(0.12, 0.11, 0.1);
    material.specularPower = 24;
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
        const frontDoor = z === 0 && x >= 15 && x <= 29 && y <= 14;
        const frontWindow = z === 0 && x >= 6 && x <= 12 && y >= 9 && y <= 12;
        const sideWindow = x === width - 1 && z >= 14 && z <= 21 && y >= 9 && y <= 12;
        if (frontDoor || frontWindow || sideWindow) continue;

        const pier = (x <= 1 || x >= width - 2) && (z <= 1 || z >= depth - 2);
        const innerPier = ((x === 14 || x === 30) && z <= 1) || ((x === 22 || x === 23) && z >= depth - 2);
        const variedBrick = ((x * 17 + y * 13 + z * 7) % 11) === 0;
        const material: MaterialKey = pier || innerPier ? "steel" : y <= 2 ? "foundation" : variedBrick ? "masonryAlt" : "masonry";
        add(x, y, z, material, material === "steel" ? 3.2 : material === "foundation" ? 3 : 2);
      }
    }
  }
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
            colorData.push(c.r, c.g, c.b, 1, c.r, c.g, c.b, 1);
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
    for (const materialKey of ["foundation", "masonry", "masonryAlt", "steel", "roof"] as MaterialKey[]) {
      const group = [...cells.values()].filter((cell) => cell.material === materialKey);
      if (!group.length) continue;
      const mesh = new Mesh(`voxel-depot-chunk-${materialKey}`, scene);
      geometryFor(group).applyToMesh(mesh, true);
      mesh.material = materials.get(materialKey)!;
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
    const visited = new Set<string>();
    const result: Cell[][] = [];
    for (const [id, start] of cells) {
      if (start.y === 0 || visited.has(id)) continue;
      const queue = [start];
      const group: Cell[] = [];
      visited.add(id);
      let anchored = false;
      for (let i = 0; i < queue.length; i++) {
        const cell = queue[i];
        group.push(cell);
        if (cell.y === 1 && cell.material === "steel") anchored = true;
        for (const d of directions) {
          const nextId = key(cell.x + d.x, cell.y + d.y, cell.z + d.z);
          const next = cells.get(nextId);
          if (next && next.y > 0 && !visited.has(nextId)) {
            visited.add(nextId);
            queue.push(next);
          }
        }
      }
      if (!anchored) result.push(group);
    }
    return result;
  }

  function detachUnsupported() {
    const unsupported = components();
    let collapsed = 0;
    for (const group of unsupported) {
      if (group.length < 4) continue;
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
      entry.position.y > 0.12 && entry.position.y < 4.7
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
  const inspectVoxel = (event: MouseEvent) => {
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
  canvas?.addEventListener("contextmenu", inspectVoxel);

  return {
    damageFront,
    update,
    getState: () => ({ remainingCells: cells.size, fallingAssemblies: falling.length, voxelPitch: pitch }),
    dispose() {
      canvas?.removeEventListener("contextmenu", inspectVoxel);
      inspectPanel.remove();
      for (const mesh of staticMeshes) mesh.dispose();
      for (const item of falling) item.mesh.dispose();
      for (const material of materials.values()) material.dispose();
      rubbleMaterial.dispose();
    },
  };
}
