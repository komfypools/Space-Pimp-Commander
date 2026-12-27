import "./lab.css";
import * as BABYLON from "@babylonjs/core";
import InitDVEBRClassic from "@divinevoxel/vlox-babylon/Init/Classic/InitDVEBRClassic";
import { InitSkybox } from "@divinevoxel/vlox-babylon/Init/Skybox/InitSkybox";
import { StartRenderer } from "@divinevoxel/vlox/Init/StartRenderer";

const $ = (id) => document.getElementById(id);
const requestedProfile = new URLSearchParams(location.search).get("profile") || (location.pathname.endsWith("/voxel-island.html") ? "procedural-island" : "official");
const profiles = {
  "terrain-heightmap": { radii: { render: 96, generation: 192, max: 256 }, sharedMemory: "package-default", startup: "fire-and-forget" },
  "procedural-island": { radii: { render: 16, generation: 32, max: 48 }, sharedMemory: "package-default", startup: "fire-and-forget" },
  official: { radii: { render: 150, generation: 250, max: 300 }, sharedMemory: "package-default", startup: "fire-and-forget" },
  "small-render-radius": { radii: { render: 8, generation: 250, max: 300 }, sharedMemory: "package-default", startup: "fire-and-forget" },
  "small-generation-radius": { radii: { render: 150, generation: 12, max: 300 }, sharedMemory: "package-default", startup: "fire-and-forget" },
  "small-max-radius": { radii: { render: 150, generation: 250, max: 16 }, sharedMemory: "package-default", startup: "fire-and-forget" },
  "medium-render-radius": { radii: { render: 64, generation: 250, max: 300 }, sharedMemory: "package-default", startup: "fire-and-forget" },
  "medium-generation-radius": { radii: { render: 150, generation: 128, max: 300 }, sharedMemory: "package-default", startup: "fire-and-forget" },
  "medium-max-radius": { radii: { render: 150, generation: 250, max: 192 }, sharedMemory: "package-default", startup: "fire-and-forget" },
  "balanced-96-160-224": { radii: { render: 96, generation: 160, max: 224 }, sharedMemory: "package-default", startup: "fire-and-forget" },
  "balanced-96-192-256": { radii: { render: 96, generation: 192, max: 256 }, sharedMemory: "package-default", startup: "fire-and-forget" },
  "balanced-128-192-256": { radii: { render: 128, generation: 192, max: 256 }, sharedMemory: "package-default", startup: "fire-and-forget" },
  "balanced-96-128-192": { radii: { render: 96, generation: 128, max: 192 }, sharedMemory: "package-default", startup: "fire-and-forget" },
  "no-shared-memory": { radii: { render: 150, generation: 250, max: 300 }, sharedMemory: "disabled", startup: "fire-and-forget" },
  "await-startup": { radii: { render: 150, generation: 250, max: 300 }, sharedMemory: "package-default", startup: "await-runTaskAsync" },
  "await-before-render-loop": { radii: { render: 150, generation: 250, max: 300 }, sharedMemory: "package-default", startup: "await-before-render-loop" },
  "custom-task-result": { radii: { render: 150, generation: 250, max: 300 }, sharedMemory: "package-default", startup: "await-with-custom-task-result" },
};
const profile = profiles[requestedProfile] ? requestedProfile : "official";
const profileConfig = profiles[profile];
$("restartVlox")?.addEventListener("click", () => window.location.reload());
$("copyVloxReport")?.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(JSON.stringify(window.__VLOX_TEST__?.report || report, null, 2));
    $("vloxState").textContent = "Diagnostics copied to clipboard";
  } catch {
    $("vloxState").textContent = "Clipboard unavailable; select and copy the report below";
  }
});
const report = {
  qualification: profile === "procedural-island" ? "procedural-voxel-island" : "official-vlox-minimal-dve_box",
  upstream_reference: "DivineVoxelEngine/demos/VloxMinimal/src/App.ts",
  vlox_version: "0.0.86",
  vlox_babylon_version: "0.0.65",
  startup_profile: profile,
  shared_memory: profileConfig.sharedMemory,
  startup_mode: profileConfig.startup,
  world_radii: profileConfig.radii,
  workers: {},
  stages: [],
};
const setState = (state, detail = "") => {
  $("vloxState").textContent = state;
  $("vloxDetail").textContent = detail;
};
const stage = (name, data = {}) => {
  report.stages.push({ name, at_ms: Math.round(performance.now()), ...data });
  $("vloxReport").textContent = JSON.stringify(report, null, 2);
};
const workerErrors = [];
window.__VLOX_TEST__ = { ready: false, report };

async function start() {
  const canvas = $("vloxCanvas");
  const engine = new BABYLON.Engine(canvas, false, {
    alpha: true,
    premultipliedAlpha: false,
    preserveDrawingBuffer: true,
  });
  engine.doNotHandleContextLost = true;
  engine.enableOfflineSupport = false;
  const scene = new BABYLON.Scene(engine);
  scene.clearColor.set(1, 1, 1, 0);
  const light = new BABYLON.HemisphericLight("", new BABYLON.Vector3(0, 1, 0), scene);
  light.intensity = 1.15;

  const worldWorker = new Worker(
    new URL("./Contexts/World/index.js", import.meta.url),
    { type: "module", name: profile },
  );
  const mesherWorkers = [new Worker(new URL("./Contexts/Mesher/index.js", import.meta.url), { type: "module" })];
  const generatorWorkers = [new Worker(
    new URL("./Contexts/Generator/index.js", import.meta.url),
    { type: "module", name: profile },
  )];
  for (const [kind, worker] of [
    ["world", worldWorker],
    ...mesherWorkers.map((worker) => ["mesher", worker]),
    ...generatorWorkers.map((worker) => ["generator", worker]),
  ]) {
    worker.addEventListener("error", (event) => {
      workerErrors.push({
        kind,
        message: event.message || event.error?.message || "Worker script failed to load or execute",
        stack: event.error?.stack || null,
        filename: event.filename || null,
        line: event.lineno || null,
        column: event.colno || null,
      });
      report.worker_errors = workerErrors;
      stage("worker-error", workerErrors[workerErrors.length - 1]);
    });
    worker.addEventListener("messageerror", () => {
      workerErrors.push({ kind, message: "worker message deserialization failed" });
      report.worker_errors = workerErrors;
      stage("worker-message-error", workerErrors[workerErrors.length - 1]);
    });
  }
  report.workers = { world: 1, mesher: 1, generator: 1, worker_policy: "official-minimal-one-per-role" };
  stage("workers-created", report.workers);

  const textureData = [
  {
    "id": "dve_box",
    "base64": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABWElEQVQ4jV2TPU7EQAyFnVHEIqBhQQIKFAp+WnKH7bbiJpyMjo47gOj4KYgoAAmWZkGEgkHfLG/wxFI0jv38/MZOqsnpdXzr7m2j2TdO2efsxlbGR0Vcvo8FHMBK4GO77TSdnlQmLFbLUaEHqevj5XmRm78/ZD8rQC7nTzWy5aWYCcmTI06MZ219759AxRhnczyx15cud/fdIJFa5YKAso+nuzwDuofYL4CxT51FQo73RMAdJXl158AU4ypenYgg13WCugnQXV1kuV/fVTmw2Nt4+7DYUgCoQQ5NxUj1RNoQTcPmVpOSEGm6dFKhDJ/us+fbQmkgQAHTRwWEkqeuWitYuoqYfNWenEXtn2JAkqf4UI2/WhoiIFRo/1KAQepNKsGjrPYfCdfwtlhhLIdYjVKjpp2mVScFAGBlMBoOBf4/8YPlEa7W+uZ/W6BQX5lAdOV9+Mubmf0CC34HxeK/tr0AAAAASUVORK5CYII="
  }
];
  const voxels = [
  {
    "id": "dve_box",
    "properties": {
      "dve_model_data": {
        "id": "dve_simple_cube",
        "modSchema": [],
        "modRelationSchema": [],
        "inputs": {
          "*": {
            "texture": "dve_box"
          }
        }
      }
    }
  }
];
  report.voxel_palette = voxels.map((voxel) => voxel.id).filter((id) => id.startsWith("spc_"));

  try {
    setState("Initializing official Vlox Babylon renderer…");
    const renderer = await InitDVEBRClassic({ textureTypes: [], substances: [], scene, textureData });
    stage("babylon-renderer-initialized", { renderer: renderer.constructor?.name || "unknown" });
    renderer.sceneOptions.levels.sunLevel = 1;

    setState("Starting Vlox worker synchronization…");
    let latestProgress = {};
    const rendererOptions = {
        renderer, worldWorker, mesherWorkers, generatorWorkers, voxels,
        ...(profile === "no-shared-memory" ? { memoryAndCPU: { useSharedMemory: false } } : {}),
        getProgress: (progress) => {
          progress.onUpdate((fraction, status) => {
            latestProgress = { fraction, status };
            report.start_renderer_progress = latestProgress;
            setState("Vlox startup: " + status, Math.round(fraction * 100) + "%");
            $("vloxReport").textContent = JSON.stringify(report, null, 2);
          });
          progress.onStartTask((task) => stage("start-renderer-task", { task }));
          progress.onEndTask((task) => stage("end-renderer-task", { task }));
        },
      };
    const DVER = await Promise.race([
      StartRenderer(rendererOptions),
      new Promise((_, reject) => setTimeout(() => reject(new Error(
        "StartRenderer timed out; last progress=" + JSON.stringify(latestProgress) +
        "; worker errors=" + JSON.stringify(workerErrors),
      )), 45000)),
    ]);
    stage("vlox-start-renderer-resolved");

    let worldStartedBeforeRenderLoop = false;
    if (profile === "await-before-render-loop") {
      const startedAt = performance.now();
      await Promise.race([
        DVER.threads.world.runTaskAsync("start-world", []),
        new Promise((_, reject) => setTimeout(() => reject(new Error("Awaited start-world task timed out before render loop after 45000ms")), 45000)),
      ]);
      worldStartedBeforeRenderLoop = true;
      stage("world-start-task-awaited-before-render-loop", { duration_ms: Math.round(performance.now() - startedAt) });
    }

    // Match VloxMinimal: skybox, camera and render loop are live before
    // the world worker is asked to perform its initial load.
    InitSkybox({ renderer });
    const islandMode = profile === "procedural-island";
    const camera = new BABYLON.FreeCamera("", islandMode ? new BABYLON.Vector3(84, 112, -112) : new BABYLON.Vector3(32, 88, -34), scene);
    camera.setTarget(islandMode ? new BABYLON.Vector3(0, 67, 0) : new BABYLON.Vector3(8, 60, 8));
    camera.speed = 2;
    camera.maxZ = 1000;
    camera.minZ = 0.01;
    camera.fov = BABYLON.Tools.ToRadians(70);
    camera.attachControl(canvas, true);
    scene.activeCamera = camera;
    scene.collisionsEnabled = false;
    camera.inertia = 0.2;
    engine.runRenderLoop(() => scene.render());
    stage("babylon-render-loop-started");

    setState(islandMode ? "Starting procedural voxel island…" : "Starting official minimal world…");
    if (profile === "custom-task-result") {
      const startedAt = performance.now();
      report.world_start_result = await DVER.threads.world.runTaskAsync("start-world", []);
      stage("world-start-task-awaited-with-custom-result", { duration_ms: Math.round(performance.now() - startedAt) });
    } else if (worldStartedBeforeRenderLoop) {
      // The world task was deliberately awaited before render-loop startup.
    } else if (profile === "await-startup") {
      const startedAt = performance.now();
      await Promise.race([
        DVER.threads.world.runTaskAsync("start-world", []),
        new Promise((_, reject) => setTimeout(() => reject(new Error("Awaited start-world task timed out after 120s")), 120000)),
      ]);
      stage("world-start-task-awaited", { duration_ms: Math.round(performance.now() - startedAt) });
    } else {
      DVER.threads.world.runTask("start-world", []);
      stage("world-start-task-dispatched");
    }

    const worldDeadline = performance.now() + 120000;
    let worldState = null;
    let worldStateError = null;
    while (performance.now() < worldDeadline) {
      try {
        worldState = await Promise.race([
          DVER.threads.world.runTaskAsync("debug-world-state", []),
          new Promise((_, reject) => setTimeout(
            () => reject(new Error("debug-world-state task timed out after 5000ms")), 5000,
          )),
        ]);
        if (worldState?.active_sector_count > 0 && worldState?.generator_count > 0) break;
      } catch (error) {
        worldStateError = String(error);
      }
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    if (!worldState?.active_sector_count || !worldState?.generator_count) {
      throw new Error("Official world startup did not become active within 120s; last state=" +
        JSON.stringify(worldState) + "; diagnostic error=" + worldStateError +
        "; worker errors=" + JSON.stringify(workerErrors));
    }
    stage("world-state-ready", worldState);

    const isVoxelMesh = (mesh) =>
      mesh.name?.toLowerCase() !== "skybox" && mesh.material?.name?.toLowerCase() !== "skybox";
    // Candidate radius profiles use a fixed observation window so their
    // mesh counts are comparable. The first mesh can appear long before
    // generation has finished, so do not sample candidates at first arrival.
    const benchmarkProfile = profile.startsWith("balanced-") || profile === "terrain-heightmap";
    const observationStart = performance.now();
    const observationDuration = benchmarkProfile ? 15000 : 30000;
    const renderDeadline = observationStart + observationDuration;
    let voxelMeshes = [];
    const meshObservation = [];
    let nextObservationAt = observationStart;
    while (performance.now() < renderDeadline) {
      voxelMeshes = scene.meshes.filter(isVoxelMesh).filter(
        (mesh) => (mesh.getTotalVertices?.() || 0) > 0,
      );
      if (benchmarkProfile && performance.now() >= nextObservationAt) {
        meshObservation.push({
          elapsed_ms: Math.round(performance.now() - observationStart),
          meshes: voxelMeshes.length,
          vertices: voxelMeshes.reduce((sum, mesh) => sum + (mesh.getTotalVertices?.() || 0), 0),
        });
        nextObservationAt = performance.now() + 1000;
      }
      if (!benchmarkProfile && voxelMeshes.length) break;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    report.mesh_observation = benchmarkProfile
      ? { duration_ms: Math.round(performance.now() - observationStart), samples: meshObservation }
      : undefined;
    // Re-sample at the end of the candidate observation window.
    voxelMeshes = scene.meshes.filter(isVoxelMesh).filter(
      (mesh) => (mesh.getTotalVertices?.() || 0) > 0,
    );
    report.world_state = worldState;
    report.scene_mesh_count = scene.meshes.length;
    report.rendered_mesh_count = voxelMeshes.length;
    report.rendered_vertex_count = voxelMeshes.reduce((sum, mesh) => sum + (mesh.getTotalVertices?.() || 0), 0);
    report.active_mesh_count = scene.getActiveMeshes().length;
    report.mesh_bounds = voxelMeshes.map((mesh) => {
      mesh.computeWorldMatrix(true);
      const bounds = mesh.getBoundingInfo().boundingBox;
      return {
        name: mesh.name, enabled: mesh.isEnabled(), visible: mesh.isVisible,
        min: bounds.minimumWorld.asArray(), max: bounds.maximumWorld.asArray(),
        vertices: mesh.getTotalVertices(), material: mesh.material?.name || null,
      };
    });
    report.worker_errors = workerErrors;
    stage("rendered-world-sample", {
      world_state: worldState, meshes: report.rendered_mesh_count,
      vertices: report.rendered_vertex_count, active_meshes: report.active_mesh_count,
      mesh_bounds: report.mesh_bounds, worker_errors: workerErrors,
    });
    if (!report.rendered_mesh_count || !report.rendered_vertex_count) {
      throw new Error("World became active but no non-skybox voxel geometry was rendered.");
    }
    report.result = "ready";
    setState(islandMode ? "Procedural voxel island rendered" : "Official Vlox baseline rendered", islandMode ? "Seeded terrain, voxel flora and geological objects generated" : "dve_box registered and Babylon voxel geometry created");
    $("vloxReport").textContent = JSON.stringify(report, null, 2);
    window.__VLOX_TEST__ = { ready: true, report };
  } catch (error) {
    report.result = "failed";
    report.error = error?.stack || String(error);
    report.worker_errors = workerErrors;
    $("vloxReport").textContent = JSON.stringify(report, null, 2);
    setState("Vlox baseline failed", error?.message || String(error));
    window.__VLOX_TEST__ = { ready: false, report };
    throw error;
  }
}
start().catch(() => {});
