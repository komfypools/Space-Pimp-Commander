#!/usr/bin/env python3
"""Wire detectRenderQuality into src/main.ts. Idempotent."""
from pathlib import Path

path = Path("src/main.ts")
text = path.read_text(encoding="utf-8")
if "detectRenderQuality" in text:
    print("main.ts already wired")
    raise SystemExit(0)

def must_replace(old: str, new: str, label: str) -> None:
    global text
    if old not in text:
        raise SystemExit(f"missing anchor: {label}")
    text = text.replace(old, new, 1)

must_replace(
    'import { createFrontierVoxelTerrain, createVoxelMountainRange } from "./world/frontier-voxel-terrain";',
    'import { createFrontierVoxelTerrain, createVoxelMountainRange } from "./world/frontier-voxel-terrain";\nimport { detectRenderQuality, freezeStaticScene } from "./rendering/quality";',
    "import",
)

must_replace(
    """const canvas = document.querySelector<HTMLCanvasElement>(\"#game\")!;
const isE2E = import.meta.env.MODE === \"e2e\";
const engine = new Engine(canvas, true, { preserveDrawingBuffer: false, stencil: true, antialias: false });
// Headless CI uses software WebGL. Render fewer pixels and at a bounded rate there
// so input, simulation, and DOM automation remain responsive under SwiftShader.
engine.setHardwareScalingLevel(isE2E ? 2.5 : 1.35);

const scene = new Scene(engine);
scene.skipPointerMovePicking = true;
const substrateDiagnostic = installSubstrateDiagnostic(scene);
scene.clearColor = new Color4(0.31, 0.48, 0.55, 1); // dusty alien blue sky, distinct from the copper terrain
scene.fogMode = Scene.FOGMODE_EXP2;
scene.fogDensity = 0.0032;
scene.fogColor = new Color3(0.39, 0.53, 0.56); // cool atmospheric haze preserves warm ground and mountain contrast
scene.collisionsEnabled = true;
scene.gravity = new Vector3(0, -0.32, 0);""",
    """const canvas = document.querySelector<HTMLCanvasElement>(\"#game\")!;
const isE2E = import.meta.env.MODE === \"e2e\";
const quality = detectRenderQuality({ e2e: isE2E });
const engine = new Engine(canvas, true, {
  preserveDrawingBuffer: false,
  stencil: true,
  antialias: quality.antialias,
  adaptToDeviceRatio: false,
});
// Device-aware pixel budget: mobile phones drop resolution before effects.
// E2E keeps a heavy scale so SwiftShader stays responsive for automation.
engine.setHardwareScalingLevel(quality.hardwareScaling);
console.info(\"SPC render quality:\", quality.tier, quality.label, {
  hardwareScaling: quality.hardwareScaling,
  terrainPitch: quality.terrainPitch,
  mountainStep: quality.mountainStep,
  webgpuAvailable: quality.webgpu,
  deviceMemoryGB: quality.deviceMemoryGB,
});

const scene = new Scene(engine);
scene.skipPointerMovePicking = true;
scene.blockMaterialDirtyMechanism = true;
const substrateDiagnostic = installSubstrateDiagnostic(scene);
scene.clearColor = new Color4(0.31, 0.48, 0.55, 1); // dusty alien blue sky, distinct from the copper terrain
scene.fogMode = Scene.FOGMODE_EXP2;
scene.fogDensity = quality.fogDensity;
scene.fogColor = new Color3(0.39, 0.53, 0.56); // cool atmospheric haze preserves warm ground and mountain contrast
scene.collisionsEnabled = true;
scene.gravity = new Vector3(0, -0.32, 0);""",
    "engine",
)

must_replace(
    """function solid(mesh: Mesh, material: PBRMaterial | StandardMaterial, collide = true) {
  mesh.material = material;
  mesh.checkCollisions = collide;
  mesh.receiveShadows = true;
  return mesh;
}""",
    """function solid(mesh: Mesh, material: PBRMaterial | StandardMaterial, collide = true) {
  mesh.material = material;
  mesh.checkCollisions = collide;
  // No ShadowGenerator in the playable path — skip receiveShadows work on mobile/desktop.
  mesh.receiveShadows = quality.receiveShadows;
  return mesh;
}""",
    "solid",
)

must_replace(
    'const frontierVoxelTerrain = createFrontierVoxelTerrain(scene, terrainMaterial, isE2E ? { pitch: 1, extent: 60 } : {});',
    'const frontierVoxelTerrain = createFrontierVoxelTerrain(scene, terrainMaterial, { pitch: quality.terrainPitch, extent: quality.terrainExtent });',
    "terrain",
)

must_replace(
    """const voxelMountainRanges = [
  createVoxelMountainRange(scene,\"Copperback\",0,81,112,42,.03,101,isE2E ? 2.5 : 1.25),
  createVoxelMountainRange(scene,\"Redglass\",-5,-83,118,44,-.06,209,isE2E ? 2.5 : 1.25),
  createVoxelMountainRange(scene,\"Cinderwall\",-82,1,106,42,Math.PI/2+.04,317,isE2E ? 2.5 : 1.25),
  createVoxelMountainRange(scene,\"Sunspine\",84,4,110,43,Math.PI/2-.05,431,isE2E ? 2.5 : 1.25),
];
console.info(\"Voxel mountain ranges generated:\",voxelMountainRanges.length,\"chunked voxel meshes\");
const moonMat = mat(\"bustoria pale moon\", \"#d7b99b\", 1);
const moon = sphere(\"Bustoria rising\", new Vector3(37, 24, 65), 10, moonMat, 18);""",
    """const mountainSpecs: Array<[string, number, number, number, number, number, number]> = [
  [\"Copperback\", 0, 81, 112, 42, 0.03, 101],
  [\"Redglass\", -5, -83, 118, 44, -0.06, 209],
  [\"Cinderwall\", -82, 1, 106, 42, Math.PI / 2 + 0.04, 317],
  [\"Sunspine\", 84, 4, 110, 43, Math.PI / 2 - 0.05, 431],
];
const voxelMountainRanges = mountainSpecs
  .slice(0, quality.mountainCount)
  .map(([name, x, z, w, d, rot, seed]) =>
    createVoxelMountainRange(scene, name, x, z, w, d, rot, seed, quality.mountainStep));
console.info(\"Voxel mountain ranges generated:\", voxelMountainRanges.length, \"chunked voxel meshes @ step\", quality.mountainStep);
const moonMat = mat(\"bustoria pale moon\", \"#d7b99b\", 1);
const moonSegments = Math.max(8, Math.round(18 * quality.meshSegmentsScale));
const moon = sphere(\"Bustoria rising\", new Vector3(37, 24, 65), 10, moonMat, moonSegments);""",
    "mountains",
)

must_replace(
    """window.addEventListener(\"resize\", () => engine.resize());

console.info(\"SPACE PIMP COMMANDER // PIMPALA FRONTIER // 0.1.0\");""",
    """window.addEventListener(\"resize\", () => engine.resize());

if (quality.freezeStaticAfterLoad) {
  // Defer one frame so initial meshes register, then freeze statics to cut per-frame matrix work.
  requestAnimationFrame(() => {
    const frozen = freezeStaticScene(scene);
    console.info(\"SPC static freeze:\", frozen);
  });
  // Imported kits arrive later — freeze again after a short settle without touching animated nodes.
  window.setTimeout(() => {
    const frozen = freezeStaticScene(scene);
    console.info(\"SPC static freeze (post-assets):\", frozen);
  }, 4000);
}

console.info(\"SPACE PIMP COMMANDER // PIMPALA FRONTIER // 0.1.0 // quality=\" + quality.tier);""",
    "freeze",
)

path.write_text(text, encoding="utf-8")
print("main.ts wired", path.stat().st_size)
