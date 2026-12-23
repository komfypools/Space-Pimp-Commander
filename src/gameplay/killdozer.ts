import {
  Color3,
  DynamicTexture,
  Mesh,
  MeshBuilder,
  Scene,
  SceneLoader,
  StandardMaterial,
  TransformNode,
  UniversalCamera,
  Vector3,
} from "@babylonjs/core";

type VoxelBlock = {
  mesh: Mesh;
  gx: number;
  gy: number;
  gz: number;
  hp: number;
  falling: boolean;
  fallSpeed: number;
};

type Debris = { mesh: Mesh; velocity: Vector3; life: number };

const keyOf = (x: number, y: number, z: number) => `${x},${y},${z}`;

export function installKilldozerGameplay(
  scene: Scene,
  camera: UniversalCamera,
  notify: (message: string) => void,
  touchControls?: { moveX: number; moveY: number },
) {
  const palette = {
    chassis: material("dozer-chassis", new Color3(0.79, 0.39, 0.12)),
    yellow: material("dozer-yellow", new Color3(0.94, 0.62, 0.13)),
    dark: material("dozer-track", new Color3(0.12, 0.12, 0.13)),
    glass: material("dozer-glass", new Color3(0.12, 0.28, 0.32)),
    steel: material("dozer-steel", new Color3(0.42, 0.45, 0.43)),
    brick: material("depot-brick", new Color3(0.55, 0.29, 0.20)),
    concrete: material("depot-concrete", new Color3(0.55, 0.51, 0.43)),
    roof: material("depot-roof", new Color3(0.24, 0.22, 0.22)),
    wood: material("contraband-crate", new Color3(0.38, 0.22, 0.12)),
    neon: material("fence-neon", new Color3(0.38, 0.9, 0.55), true),
  };
  palette.glass.alpha = 0.28;
  function material(name: string, color: Color3, emissive = false) {
    const result = new StandardMaterial(name, scene);
    result.diffuseColor = color;
    result.specularColor = new Color3(0.18, 0.16, 0.13);
    if (emissive) result.emissiveColor = color.scale(0.8);
    return result;
  }

  const hud = document.createElement("section");
  hud.id = "killdozer-hud";
  hud.innerHTML = `
    <div class="kd-topline"><span class="kd-dot"></span> PIMPALA / BOOTY BAY <b>LIVE TERRITORY</b></div>
    <div class="kd-stats">
      <div><small>CASH</small><strong id="kd-cash">$2,500</strong></div>
      <div><small>CONTRABAND</small><strong id="kd-product">0 crates</strong></div>
      <div><small>HEAT</small><strong id="kd-heat">LOW</strong></div>
    </div>
    <div class="kd-objective"><small>CURRENT JOB</small><strong id="kd-job">COLLECT THE DEBT</strong><span id="kd-progress">RIVAL DEPOT · 0% DEMOLISHED</span></div>
    <div class="kd-controls" id="kd-controls">B ENTER KILLDOZER · WASD DRIVE · SPACE LOWER BLADE · G SELL AT FENCE</div>
    <div class="kd-meter"><i id="kd-meter-fill"></i></div>`;
  document.body.appendChild(hud);
  const style = document.createElement("style");
  style.textContent = `
    #killdozer-hud{position:fixed;z-index:4;top:104px;left:28px;width:292px;padding:12px 14px 11px;background:linear-gradient(135deg,rgba(25,22,24,.9),rgba(47,31,25,.78));border:1px solid rgba(229,166,83,.55);box-shadow:0 8px 28px #160f18aa;color:#f6e4c9;font-family:'DM Mono',monospace;pointer-events:none;backdrop-filter:blur(7px)}
    .kd-topline{font-size:8px;letter-spacing:1.1px;color:#e7c69d}.kd-topline b{float:right;color:#a9ce8a;font-weight:400}.kd-dot{display:inline-block;width:6px;height:6px;border-radius:50%;background:#a9ce8a;margin-right:6px;box-shadow:0 0 9px #a9ce8a}
    .kd-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:13px 0 11px}.kd-stats small,.kd-objective small{display:block;font-size:7px;letter-spacing:1px;color:#c9a987}.kd-stats strong{display:block;margin-top:3px;font:700 17px 'Barlow Condensed',sans-serif;color:#f2c078}
    .kd-objective{border-top:1px solid #a87c514d;padding-top:9px}.kd-objective strong{display:block;margin:3px 0;font:800 16px 'Barlow Condensed',sans-serif;letter-spacing:.8px}.kd-objective span{font-size:8px;color:#d8b99b}
    .kd-controls{margin-top:9px;font-size:7px;line-height:1.6;color:#d7c1a6}.kd-meter{height:4px;margin-top:9px;background:#5a4235}.kd-meter i{display:block;width:0;height:100%;background:#e5a653;transition:width .2s}
    body:not(.frontier-started) #killdozer-hud{opacity:.3}
    @media(max-width:760px){#killdozer-hud{top:91px;left:12px;width:220px;padding:8px 9px}.kd-stats{margin:8px 0}.kd-stats strong{font-size:14px}.kd-objective strong{font-size:13px}.kd-controls{font-size:6px}}
    @media(max-width:760px){#mobile-controls .mobile-actions{max-width:190px;flex-wrap:wrap;justify-content:flex-end;gap:6px}.kd-mobile-button{width:48px!important;height:48px!important}}
    #mobile-controls .kd-mobile-button{border:1px solid rgba(245,210,164,.8);border-radius:50%;width:54px;height:54px;background:rgba(35,27,37,.86);color:#ffedcf;font:800 9px 'DM Mono';touch-action:none}
    #mobile-controls .kd-mobile-button.active{background:#d89b55;color:#241b25}
  `;
  document.head.appendChild(style);

  const cashNode = hud.querySelector<HTMLElement>("#kd-cash")!;
  const productNode = hud.querySelector<HTMLElement>("#kd-product")!;
  const heatNode = hud.querySelector<HTMLElement>("#kd-heat")!;
  const jobNode = hud.querySelector<HTMLElement>("#kd-job")!;
  const progressNode = hud.querySelector<HTMLElement>("#kd-progress")!;
  const meterNode = hud.querySelector<HTMLElement>("#kd-meter-fill")!;
  const controlsNode = hud.querySelector<HTMLElement>("#kd-controls")!;

  const dozer = new TransformNode("Pimpala Killdozer", scene);
  dozer.position.set(-5, 0, -15);
  dozer.rotation.y = 0;
  const part = (name: string, size: Vector3, position: Vector3, mat: StandardMaterial, parent = dozer) => {
    const mesh = MeshBuilder.CreateBox(name, { width: size.x, height: size.y, depth: size.z }, scene);
    mesh.position.copyFrom(position);
    mesh.material = mat;
    mesh.parent = parent;
    mesh.isPickable = false;
    return mesh;
  };
  part("dozer lower chassis", new Vector3(2.7, 0.8, 3.25), new Vector3(0, 1.0, -0.05), palette.chassis);
  part("dozer engine hood", new Vector3(2.35, 0.9, 1.65), new Vector3(0, 1.55, 0.85), palette.yellow);
  part("cab left pillar", new Vector3(0.16, 1.55, 0.16), new Vector3(-0.82, 2.08, -0.82), palette.yellow);
  part("cab right pillar", new Vector3(0.16, 1.55, 0.16), new Vector3(0.82, 2.08, -0.82), palette.yellow);
  part("cab rear bulkhead", new Vector3(1.65, 1.45, 0.14), new Vector3(0, 2.05, -1.52), palette.chassis);
  part("cab windshield", new Vector3(1.42, 0.88, 0.045), new Vector3(0, 2.25, -0.105), palette.glass);
  part("cab dashboard", new Vector3(1.55, 0.22, 0.48), new Vector3(0, 1.55, -0.12), palette.dark);
  part("dozer roof", new Vector3(2.05, 0.16, 1.65), new Vector3(0, 2.94, -0.85), palette.yellow);
  part("dozer blade arms", new Vector3(0.2, 0.22, 1.75), new Vector3(-1.18, 0.95, 1.75), palette.steel);
  part("dozer blade arm right", new Vector3(0.2, 0.22, 1.75), new Vector3(1.18, 0.95, 1.75), palette.steel);
  const blade = part("heavy steel bulldozer blade", new Vector3(4.0, 1.15, 0.28), new Vector3(0, 0.72, 2.45), palette.steel);
  blade.rotation.x = -0.12;
  part("blade cutting edge", new Vector3(4.06, 0.13, 0.34), new Vector3(0, 0.15, 2.47), palette.dark);
  for (const side of [-1, 1]) {
    part("continuous track housing", new Vector3(0.56, 1.15, 3.85), new Vector3(side * 1.53, 0.82, 0), palette.dark);
    for (let tread = 0; tread < 11; tread++) {
      part("track tread", new Vector3(0.62, 0.11, 0.22), new Vector3(side * 1.55, 0.28 + (tread % 2) * 0.72, -1.65 + tread * 0.33), palette.steel);
    }
    part("exhaust stack", new Vector3(0.18, 0.7, 0.18), new Vector3(side * 0.72, 2.1, 0.72), palette.dark);
  }
  dozer.setEnabled(true);

  // The rival depot is built as individually breakable masonry cells. This is
  // a game object, not a map-conversion demo: every cell has health and support.
  const depotCenter = new Vector3(-5, 0, 13);
  const depotRoot = new TransformNode("Rival distribution depot", scene);
  const blocks: VoxelBlock[] = [];
  const blockMap = new Map<string, VoxelBlock>();
  const blockSize = 0.94;
  const addBlock = (gx: number, gy: number, gz: number) => {
    const mesh = MeshBuilder.CreateBox(`depot voxel ${gx} ${gy} ${gz}`, { size: blockSize }, scene);
    mesh.position.set(depotCenter.x + gx * blockSize, 0.47 + gy * blockSize, depotCenter.z + gz * blockSize);
    mesh.material = (gy === 0 || gy === 1) ? palette.concrete : palette.brick;
    mesh.parent = depotRoot;
    mesh.isPickable = false;
    const block: VoxelBlock = { mesh, gx, gy, gz, hp: gy < 2 ? 2 : 1, falling: false, fallSpeed: 0 };
    blocks.push(block);
    blockMap.set(keyOf(gx, gy, gz), block);
  };
  // Eight-wide, six-deep warehouse with a deliberate loading-bay opening.
  for (let gy = 0; gy < 5; gy++) {
    for (let gx = -4; gx <= 4; gx++) {
      for (let gz = -3; gz <= 3; gz++) {
        const isWall = gx === -4 || gx === 4 || gz === -3 || gz === 3;
        if (!isWall) continue;
        // Loading-bay aperture in the south face; the player can smash the lintel.
        if (gz === -3 && Math.abs(gx) <= 1 && gy <= 1) continue;
        addBlock(gx, gy, gz);
      }
    }
  }
  const roof = MeshBuilder.CreateBox("rival depot roof", { width: 9.1, height: 0.32, depth: 7.1 }, scene);
  roof.position.set(depotCenter.x, 4.95, depotCenter.z);
  roof.material = palette.roof;
  roof.parent = depotRoot;
  roof.isPickable = false;

  // Large painted sign makes the target legible from the approach road.
  const signTexture = new DynamicTexture("rival depot sign texture", { width: 768, height: 256 }, scene, false);
  signTexture.hasAlpha = true;
  const signCtx = signTexture.getContext() as unknown as CanvasRenderingContext2D;
  signCtx.fillStyle = "#241d1c";
  signCtx.fillRect(0, 0, 768, 256);
  signCtx.strokeStyle = "#e4a14f";
  signCtx.lineWidth = 12;
  signCtx.strokeRect(8, 8, 752, 240);
  signCtx.fillStyle = "#f3c47d";
  signCtx.font = "bold 58px sans-serif";
  signCtx.textAlign = "center";
  signCtx.fillText("RIVAL DISTRIBUTION", 384, 105);
  signCtx.font = "bold 36px sans-serif";
  signCtx.fillText("NO CREDIT  /  NO MERCY", 384, 172);
  signTexture.update();
  const signMat = new StandardMaterial("rival depot sign material", scene);
  signMat.diffuseTexture = signTexture;
  signMat.emissiveColor = new Color3(0.24, 0.12, 0.04);
  const sign = MeshBuilder.CreatePlane("rival depot sign", { width: 7.6, height: 2.4 }, scene);
  sign.position.set(depotCenter.x, 5.95, depotCenter.z - 3.68);
  sign.rotation.y = Math.PI;
  sign.material = signMat;
  sign.parent = depotRoot;
  sign.isPickable = false;

  // A buyer's neon marker establishes a simple contraband cash-out loop.
  const fence = new TransformNode("black market fence", scene);
  fence.position.set(5.5, 0, 4.5);
  const fencePost = MeshBuilder.CreateBox("fence buyer booth", { width: 2.2, height: 2.6, depth: 1.2 }, scene);
  fencePost.position.set(0, 1.3, 0);
  fencePost.material = palette.dark;
  fencePost.parent = fence;
  const fenceSign = MeshBuilder.CreatePlane("fence buyer sign", { width: 2.0, height: 0.65 }, scene);
  fenceSign.position.set(0, 2.15, -0.62);
  fenceSign.rotation.y = Math.PI;
  fenceSign.material = palette.neon;
  fenceSign.parent = fence;

  // Rival protection is represented by a real rigged CC0 character asset.
  const guardRoot = new TransformNode("Rival depot enforcer", scene);
  guardRoot.position.set(-10.2, 0, 12.5);
  let guardAlive = true;
  let guardLoaded = false;
  let guardAnimations: import("@babylonjs/core").AnimationGroup[] = [];
  let guardActiveAnimation: import("@babylonjs/core").AnimationGroup | null = null;
  let guardWaypoint = 0;
  const guardWaypoints = [new Vector3(-10.2, 0, 12.5), new Vector3(-10.2, 0, 16.2), new Vector3(-8.7, 0, 16.2), new Vector3(-8.7, 0, 12.5)];
  let guardNoticeCooldown = 0;
  function setGuardAnimation(name: "idle" | "walk" | "run") {
    const next = guardAnimations.find((group) => group.name.toLowerCase().includes(name)) ?? (name === "idle" ? guardAnimations[0] : undefined);
    if (!next || next === guardActiveAnimation) return;
    guardActiveAnimation?.stop();
    next.start(true);
    guardActiveAnimation = next;
  }
  async function loadRivalGuard() {
    const imported = await SceneLoader.ImportMeshAsync("", import.meta.env.BASE_URL + "assets/npc/", "frontier-shepherd.glb", scene);
    const modelRoot = imported.meshes[0];
    if (!modelRoot) throw new Error("Rival enforcer GLB contains no root mesh.");
    modelRoot.parent = guardRoot;
    modelRoot.position.set(0, 0, 0);
    modelRoot.computeWorldMatrix(true);
    const bounds = modelRoot.getHierarchyBoundingVectors(true);
    const sourceHeight = bounds.max.y - bounds.min.y;
    if (!Number.isFinite(sourceHeight) || sourceHeight <= 0) throw new Error("Rival enforcer GLB has invalid bounds.");
    const scale = 2.05 / sourceHeight;
    modelRoot.scaling.scaleInPlace(scale);
    modelRoot.position.y = -bounds.min.y * scale;
    for (const mesh of imported.meshes) {
      mesh.checkCollisions = false;
      mesh.isPickable = true;
      mesh.metadata = { ...(mesh.metadata ?? {}), worldObjectId: "pimpala.booty-bay.rival-enforcer", objectType: "npc", faction: "Rival Distribution" };
    }
    guardAnimations = imported.animationGroups;
    setGuardAnimation("idle");
    guardLoaded = true;
    notify("A rival enforcer is guarding the depot. Pay him off or bring the blade.");
  }
  void loadRivalGuard().catch((error: unknown) => {
    console.error("Rival enforcer asset could not load:", error);
    notify("The rival enforcer couldn't make it to the depot.");
  });

  const crates: Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const crate = MeshBuilder.CreateBox(`contraband crate ${i + 1}`, { size: 0.9 }, scene);
    crate.position.set(depotCenter.x - 1.5 + (i % 2) * 2.2, 0.48, depotCenter.z + 0.3 + Math.floor(i / 2) * 1.7);
    crate.material = palette.wood;
    crate.parent = depotRoot;
    crate.isPickable = false;
    crates.push(crate);
  }

  const debris: Debris[] = [];
  let cash = 2500;
  let product = 0;
  let heat = 0;
  let demolished = 0;
  let claimed = false;
  let driving = false;
  let bladeDown = false;
  let speed = 0;
  let hitCooldown = 0;
  let hudTimer = 0;
  let demolitionRewardPaid = false;
  const keys = new Set<string>();
  const mobileActions = document.querySelector<HTMLElement>(".mobile-actions");
  const mobileButtons: HTMLButtonElement[] = [];
  if (mobileActions) {
    for (const [label, action] of [["DOZER", "dozer"], ["BLADE", "blade"], ["DEAL", "deal"]] as const) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "kd-mobile-button";
      button.textContent = label;
      button.setAttribute("aria-label", action === "dozer" ? "Enter or exit Killdozer" : action === "deal" ? "Sell contraband" : "Lower bulldozer blade");
      mobileActions.appendChild(button);
      mobileButtons.push(button);
      if (action === "dozer") {
        button.addEventListener("click", () => toggleDriving());
      } else if (action === "deal") {
        button.addEventListener("click", () => sellProduct());
      } else {
        button.addEventListener("pointerdown", (event) => { event.preventDefault(); bladeDown = true; button.classList.add("active"); });
        const release = () => { bladeDown = false; button.classList.remove("active"); };
        button.addEventListener("pointerup", release);
        button.addEventListener("pointercancel", release);
        button.addEventListener("pointerleave", release);
      }
    }
  }

  function updateHud() {
    cashNode.textContent = `$${cash.toLocaleString()}`;
    productNode.textContent = `${product} units`;
    heatNode.textContent = heat < 20 ? "LOW" : heat < 55 ? "WARM" : heat < 85 ? "HOT" : "BUSTED";
    heatNode.style.color = heat < 20 ? "#b9d59a" : heat < 55 ? "#efc477" : "#f18b66";
    const percentage = Math.round((demolished / blocks.length) * 100);
    progressNode.textContent = `RIVAL DEPOT · ${percentage}% DEMOLISHED`;
    meterNode.style.width = `${percentage}%`;
    if (claimed) jobNode.textContent = "TERRITORY TAKEN";
    else if (percentage > 35) jobNode.textContent = "BREAK THEIR HOLD";
    else jobNode.textContent = "COLLECT THE DEBT";
    controlsNode.textContent = driving
      ? "WASD DRIVE · MOUSE STEER · HOLD SPACE FOR BLADE · B DISMOUNT · G SELL AT FENCE"
      : "B ENTER KILLDOZER · E EXPLORE · F INHABIT · G SELL AT FENCE";
  }

  function toggleDriving() {
    driving = !driving;
    if (driving) {
      camera.position.copyFrom(dozer.position.add(new Vector3(0, 2.35, -0.45)));
      camera.rotation.set(0, dozer.rotation.y, 0);
      camera.speed = 0;
      camera.checkCollisions = false;
      notify("KILLDOZER ONLINE. Drive to the rival depot. Hold SPACE to lower the blade.");
    } else {
      camera.position.copyFrom(dozer.position.add(new Vector3(0, 1.8, -2.8)));
      camera.rotation.set(0, dozer.rotation.y, 0);
      camera.speed = 1.15;
      camera.checkCollisions = true;
      speed = 0;
      notify("You climb out of the Killdozer. The engine keeps rumbling.");
    }
    updateHud();
  }

  function damageDepot() {
    const forward = new Vector3(Math.sin(dozer.rotation.y), 0, Math.cos(dozer.rotation.y));
    const candidates = blocks
      .filter((block) => !block.falling && block.mesh.isEnabled())
      .map((block) => {
        const delta = block.mesh.position.subtract(dozer.position);
        const ahead = Vector3.Dot(delta, forward);
        const lateral = Math.abs(delta.x * forward.z - delta.z * forward.x);
        return { block, ahead, lateral, distance: delta.length() };
      })
      .filter((entry) => entry.ahead > 1.65 && entry.ahead < 4.8 && entry.lateral < 2.35 && entry.block.mesh.position.y < 4.8)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 5);
    if (!candidates.length) return;
    for (const { block } of candidates) {
      block.hp -= 1;
      if (block.hp <= 0) {
        block.mesh.dispose();
        blockMap.delete(keyOf(block.gx, block.gy, block.gz));
        demolished++;
        cash += 4;
        if (debris.length < 22) {
          const shard = MeshBuilder.CreateBox("flying masonry debris", { size: 0.42 }, scene);
          shard.position.copyFrom(block.mesh.position);
          shard.material = block.gy < 2 ? palette.concrete : palette.brick;
          debris.push({ mesh: shard, velocity: new Vector3((Math.random() - 0.5) * 4, 2 + Math.random() * 3, 2 + Math.random() * 4), life: 2.8 });
        }
      }
    }
    heat = Math.min(100, heat + 0.25);
    if (!claimed && demolished / blocks.length >= 0.58) {
      claimed = true;
      cash += 1500;
      heat = Math.min(100, heat + 18);
      notify("BOOTY BAY TERRITORY CAPTURED. Rival depot is broken. $1,500 takeover payout.");
    }
    if (demolished / blocks.length >= 0.42 && roof.isEnabled()) {
      roof.dispose();
      sign.dispose();
      notify("The depot roof gives way. Their operation is exposed.");
    }
  }

  function collectCrates() {
    for (const crate of crates) {
      if (!crate.isEnabled()) continue;
      if (Vector3.Distance(dozer.position, crate.position) < 2.8 || (!driving && Vector3.Distance(camera.position, crate.position) < 2.2)) {
        crate.dispose();
        product += 5;
        heat = Math.min(100, heat + 3);
        notify("Contraband recovered: +5 units. Find the fence buyer to cash out.");
      }
    }
  }

  function sellProduct() {
    if (product <= 0) {
      notify("The fence buyer laughs. Bring something worth selling.");
      return;
    }
    const nearFence = Vector3.Distance(camera.position, fence.position) < 5.5 || (driving && Vector3.Distance(dozer.position, fence.position) < 5.5);
    if (!nearFence) {
      notify("No buyer here. Take the contraband to the neon FENCE booth.");
      return;
    }
    const payout = product * 125;
    cash += payout;
    heat = Math.min(100, heat + Math.max(2, product * 0.4));
    notify(`DEAL CLOSED. ${product} units sold for $${payout.toLocaleString()}.`);
    product = 0;
    updateHud();
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const key = event.key.toLowerCase();
    if (key === "b" && !event.repeat) {
      event.preventDefault();
      toggleDriving();
      return;
    }
    if (key === " " && driving) {
      event.preventDefault();
      bladeDown = true;
    }
    if (key === "g" && !event.repeat) sellProduct();
    if (key === "e" && !driving && guardAlive && Vector3.Distance(camera.position, guardRoot.position.add(new Vector3(0, 1, 0))) < 3.6) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (cash >= 500) {
        cash -= 500;
        heat = Math.max(0, heat - 28);
        guardRoot.setEnabled(false);
        guardAlive = false;
        notify("You paid off the rival enforcer. He takes the money and disappears. Heat drops.");
      } else {
        notify("Rival enforcer: five hundred credits, or this gets ugly.");
      }
      updateHud();
      return;
    }
    if (driving && ["w", "a", "s", "d", " "].includes(key)) event.preventDefault();
    keys.add(key);
  };
  const onKeyUp = (event: KeyboardEvent) => {
    const key = event.key.toLowerCase();
    keys.delete(key);
    if (key === " ") bladeDown = false;
  };
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  const observer = scene.onBeforeRenderObservable.add(() => {
    const dt = Math.min(scene.getEngine().getDeltaTime() / 1000, 0.1);
    hitCooldown = Math.max(0, hitCooldown - dt);
    if (guardAlive && guardLoaded) {
      const guardTarget = guardWaypoints[guardWaypoint];
      const gx = guardTarget.x - guardRoot.position.x;
      const gz = guardTarget.z - guardRoot.position.z;
      const guardDistance = Math.hypot(gx, gz);
      if (guardDistance < 0.16) {
        guardWaypoint = (guardWaypoint + 1) % guardWaypoints.length;
        setGuardAnimation("idle");
      } else {
        const step = Math.min(guardDistance, 1.0 * dt);
        guardRoot.position.x += (gx / guardDistance) * step;
        guardRoot.position.z += (gz / guardDistance) * step;
        guardRoot.rotation.y = Math.atan2(gx, gz);
        setGuardAnimation("walk");
      }
      guardNoticeCooldown = Math.max(0, guardNoticeCooldown - dt);
      const playerDistance = Vector3.Distance(camera.position, guardRoot.position);
      if (!driving && playerDistance < 5 && guardNoticeCooldown <= 0) {
        notify("Rival enforcer: this depot belongs to somebody. Press E to settle up.");
        guardNoticeCooldown = 8;
      }
      if (driving && Vector3.Distance(dozer.position, guardRoot.position) < 2.25) {
        guardAlive = false;
        guardRoot.setEnabled(false);
        product += 8;
        heat = Math.min(100, heat + 15);
        notify("RIVAL ENFORCER RUN OVER. His stash is yours: +8 units. Heat is rising.");
      }
    }
    if (driving) {
      // Mouse/touch look rotates the vehicle heading; A/D supplies an additional steering input.
      const mouseSteer = camera.rotation.y - dozer.rotation.y;
      dozer.rotation.y += mouseSteer;
      const keyboardThrottle = (keys.has("w") ? 1 : 0) - (keys.has("s") ? 1 : 0);
      const keyboardSteer = (keys.has("d") ? 1 : 0) - (keys.has("a") ? 1 : 0);
      const throttle = Math.max(-1, Math.min(1, keyboardThrottle - (touchControls?.moveY ?? 0)));
      const steer = Math.max(-1, Math.min(1, keyboardSteer + (touchControls?.moveX ?? 0)));
      const maxSpeed = throttle >= 0 ? 8.5 : 4.2;
      speed += throttle * 8.5 * dt;
      speed *= Math.pow(0.985, dt * 60);
      speed = Math.max(-maxSpeed, Math.min(maxSpeed, speed));
      dozer.rotation.y += steer * Math.min(1, Math.abs(speed) / 2.5) * 1.15 * dt * (speed < 0 ? -1 : 1);
      const forward = new Vector3(Math.sin(dozer.rotation.y), 0, Math.cos(dozer.rotation.y));
      const next = dozer.position.add(forward.scale(speed * dt));
      next.x = Math.max(-34, Math.min(34, next.x));
      next.z = Math.max(-30, Math.min(60, next.z));
      dozer.position.copyFrom(next);
      camera.position.set(dozer.position.x, dozer.position.y + 2.35, dozer.position.z - 0.45);
      camera.rotation.y = dozer.rotation.y;
      camera.rotation.x = Math.max(-0.8, Math.min(0.8, camera.rotation.x));
      if (bladeDown && Math.abs(speed) > 0.7 && hitCooldown <= 0) {
        damageDepot();
        hitCooldown = 0.14;
      }
      if (Math.abs(speed) > 1.2 && demolished < blocks.length) {
        const depotDistance = Vector3.Distance(dozer.position, depotCenter);
        if (depotDistance < 6.2 && !bladeDown) speed *= 0.68;
      }
    }
    // Unsupported wall cells fall under gravity, so taking out a foundation
    // undermines the courses above it instead of merely deleting a texture.
    for (const block of blocks) {
      if (!block.mesh.isEnabled()) continue;
      if (!block.falling && block.gy > 0 && !blockMap.has(keyOf(block.gx, block.gy - 1, block.gz))) {
        block.falling = true;
        blockMap.delete(keyOf(block.gx, block.gy, block.gz));
      }
      if (block.falling) {
        block.fallSpeed += 15 * dt;
        block.mesh.position.y -= block.fallSpeed * dt;
        if (block.mesh.position.y <= 0.47) {
          block.mesh.position.y = 0.47;
          block.falling = false;
          block.fallSpeed = 0;
          block.gy = 0;
        }
      }
    }
    for (let i = debris.length - 1; i >= 0; i--) {
      const item = debris[i];
      item.life -= dt;
      item.velocity.y -= 11 * dt;
      item.mesh.position.addInPlace(item.velocity.scale(dt));
      if (item.mesh.position.y < 0.22) {
        item.mesh.position.y = 0.22;
        item.velocity.y *= -0.22;
        item.velocity.x *= 0.7;
        item.velocity.z *= 0.7;
      }
      item.mesh.rotation.x += dt * 2;
      item.mesh.rotation.z += dt * 1.7;
      if (item.life <= 0) {
        item.mesh.dispose();
        debris.splice(i, 1);
      }
    }
    collectCrates();
    if (heat > 0) heat = Math.max(0, heat - dt * 0.06);
    hudTimer += dt;
    if (hudTimer > 0.2) {
      hudTimer = 0;
      updateHud();
    }
  });

  updateHud();
  notify("A rival distribution depot has been marked on the outskirts. The Killdozer is parked nearby.");
  return {
    getState: () => ({ driving, speed, cash, product, heat, demolished, totalBlocks: blocks.length, claimed, guardAlive, guardLoaded }),
    dispose: () => {
      scene.onBeforeRenderObservable.remove(observer);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      hud.remove();
      style.remove();
      dozer.dispose(false, true);
      depotRoot.dispose(false, true);
      fence.dispose(false, true);
      mobileButtons.forEach((button) => button.remove());
    },
  };
}
