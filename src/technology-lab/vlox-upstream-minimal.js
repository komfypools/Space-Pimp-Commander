import {
  Engine, Scene, Vector3, HemisphericLight, FreeCamera, Tools,
} from "@babylonjs/core";
import InitDVErenderer from "@divinevoxel/vlox-babylon/Init/Classic/InitDVEBRClassic";
import { StartRenderer } from "@divinevoxel/vlox/Init/StartRenderer";
import { InitSkybox } from "@divinevoxel/vlox-babylon/Init/Skybox/InitSkybox";

const status = document.getElementById("status");
const view = document.getElementById("view");
const report = {
  qualification: "upstream-vlox-minimal",
  vlox_version: "0.0.86",
  vlox_babylon_version: "0.0.65",
  worker_counts: {},
  worker_errors: [],
  stages: [],
};
const setStatus = (message) => {
  status.textContent = message;
  report.status = message;
  window.__VLOX_MINIMAL__ = { ready: false, report };
};
const stage = (name, data = {}) => {
  report.stages.push({ name, at_ms: Math.round(performance.now()), ...data });
  window.__VLOX_MINIMAL__ = { ready: false, report };
};

async function startUpstreamMinimal() {
  const canvas = document.createElement("canvas");
  canvas.id = "render-canvas";
  view.replaceChildren(canvas);

  // Keep the upstream allocation formula, but guarantee one worker for each
  // role on browsers that report fewer than four logical CPUs.
  const halfThreads = Math.max(1, Math.ceil((navigator.hardwareConcurrency - 3) / 2));
  const worldWorker = new Worker(
    new URL("./Contexts/World/index.js", import.meta.url),
    { type: "module" },
  );
  const mesherWorkers = [];
  for (let i = 0; i < halfThreads; i++) {
    mesherWorkers.push(new Worker(
      new URL("./Contexts/Mesher/index.js", import.meta.url),
      { type: "module" },
    ));
  }
  const generatorWorkers = [];
  for (let i = 0; i < halfThreads; i++) {
    generatorWorkers.push(new Worker(
      new URL("./Contexts/Generator/index.js", import.meta.url),
      { type: "module" },
    ));
  }

  for (const [role, worker] of [
    ["world", worldWorker],
    ...mesherWorkers.map((worker) => ["mesher", worker]),
    ...generatorWorkers.map((worker) => ["generator", worker]),
  ]) {
    worker.addEventListener("error", (event) => {
      report.worker_errors.push({
        role, message: event.message || "worker failed",
        filename: event.filename || "", line: event.lineno || 0,
        column: event.colno || 0,
      });
      stage("worker-error", report.worker_errors.at(-1));
      setStatus(`Vlox ${role} worker error: ${event.message || "worker failed"}`);
    });
    worker.addEventListener("messageerror", () => {
      report.worker_errors.push({ role, message: "worker message could not be decoded" });
      stage("worker-message-error", report.worker_errors.at(-1));
      setStatus(`Vlox ${role} worker message could not be decoded.`);
    });
  }
  report.worker_counts = {
    world: 1, mesher: mesherWorkers.length, generator: generatorWorkers.length,
    hardware_concurrency: navigator.hardwareConcurrency || null,
  };
  stage("workers-created", report.worker_counts);

  const engine = new Engine(canvas, false, {
    alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true,
  });
  engine.doNotHandleContextLost = true;
  engine.enableOfflineSupport = false;
  const scene = new Scene(engine);
  scene.clearColor.set(1, 1, 1, 0);
  const light = new HemisphericLight("", new Vector3(0, 0, 0), scene);
  light.specular.set(0, 0, 0);

  setStatus("Initializing the official Classic Babylon renderer…");
  const renderer = await InitDVErenderer({
    textureTypes: [],
    substances: [],
    scene,
    textureData: [{
      id: "dve_box",
      base64: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABWElEQVQ4jV2TPU7EQAyFnVHEIqBhQQIKFAp+WnKH7bbiJpyMjo47gOj4KYgoAAmWZkGEgkHfLG/wxFI0jv38/MZOqsnpdXzr7m2j2TdO2efsxlbGR0Vcvo8FHMBK4GO77TSdnlQmLFbLUaEHqevj5XmRm78/ZD8rQC7nTzWy5aWYCcmTI06MZ219759AxRhnczyx15cud/fdIJFa5YKAso+nuzwDuofYL4CxT51FQo73RMAdJXl158AU4ypenYgg13WCugnQXV1kuV/fVTmw2Nt4+7DYUgCoQQ5NxUj1RNoQTcPmVpOSEGm6dFKhDJ/us+fbQmkgQAHTRwWEkqeuWitYuoqYfNWenEXtn2JAkqf4UI2/WhoiIFRo/1KAQepNKsGjrPYfCdfwtlhhLIdYjVKjpp2mVScFAGBlMBoOBf4/8YPlEa7W+uZ/W6BQX5lAdOV9+Mubmf0CC34HxeK/tr0AAAAASUVORK5CYII=",
    }],
  });
  renderer.sceneOptions.levels.sunLevel = 1;
  stage("babylon-renderer-initialized");

  setStatus("Starting Vlox with the official worker set…");
  const DVER = await StartRenderer({
    renderer,
    worldWorker,
    mesherWorkers,
    generatorWorkers,
    voxels: [{
      id: "dve_box",
      properties: {
        dve_model_data: {
          id: "dve_simple_cube",
          modSchema: [],
          modRelationSchema: [],
          inputs: { "*": { texture: "dve_box" } },
        },
      },
    }],
  });
  stage("vlox-start-renderer-resolved");

  InitSkybox({ renderer });
  // Match the upstream minimal camera framing for its flat y=60 world.
  const camera = new FreeCamera("", new Vector3(32, 88, -34), scene);
  camera.setTarget(new Vector3(8, 60, 8));
  camera.speed = 2;
  camera.maxZ = 1000;
  camera.minZ = 0.01;
  camera.fov = Tools.ToRadians(70);
  camera.attachControl(canvas, true);
  scene.activeCamera = camera;
  scene.collisionsEnabled = false;
  camera.inertia = 0.2;

  engine.runRenderLoop(() => scene.render());
  engine.resize();
  window.addEventListener("resize", () => engine.resize());
  stage("babylon-render-loop-started");

  setStatus("Dispatching the upstream initial world task…");
  DVER.threads.world.runTask("start-world", []);
  stage("world-start-task-dispatched");

  const worldDeadline = performance.now() + 120000;
  let worldState = null;
  let worldStateError = null;
  while (performance.now() < worldDeadline) {
    try {
      worldState = await Promise.race([
        DVER.threads.world.runTaskAsync("debug-world-state", []),
        new Promise((_, reject) => setTimeout(
          () => reject(new Error("debug-world-state timed out after 5s")), 5000,
        )),
      ]);
      if (worldState?.active_sector_count > 0 && worldState?.generator_count > 0) break;
    } catch (error) {
      worldStateError = String(error);
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  report.world_state = worldState;
  if (!worldState?.active_sector_count || !worldState?.generator_count) {
    throw new Error("World worker did not report active sectors and a generator within 120s. " +
      JSON.stringify({ worldState, worldStateError, workerErrors: report.worker_errors }));
  }
  stage("world-state-ready", worldState);

  const renderDeadline = performance.now() + 30000;
  let voxelMeshes = [];
  while (performance.now() < renderDeadline) {
    voxelMeshes = scene.meshes.filter((mesh) =>
      mesh.name?.toLowerCase() !== "skybox" &&
      mesh.material?.name?.toLowerCase() !== "skybox" &&
      (mesh.getTotalVertices?.() || 0) > 0
    );
    if (voxelMeshes.length > 0) break;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  report.scene_mesh_count = scene.meshes.length;
  report.rendered_mesh_count = voxelMeshes.length;
  report.rendered_vertex_count = voxelMeshes.reduce(
    (sum, mesh) => sum + (mesh.getTotalVertices?.() || 0), 0,
  );
  report.meshes = voxelMeshes.map((mesh) => ({
    name: mesh.name,
    vertices: mesh.getTotalVertices(),
    material: mesh.material?.name || null,
  }));
  if (!report.rendered_mesh_count || !report.rendered_vertex_count) {
    throw new Error("World became active but Babylon did not create visible voxel geometry.");
  }
  if (report.worker_errors.length) {
    throw new Error("Vlox workers reported errors: " + JSON.stringify(report.worker_errors));
  }
  stage("voxel-geometry-rendered", {
    meshes: report.rendered_mesh_count, vertices: report.rendered_vertex_count,
  });
  report.result = "ready";
  setStatus("Vlox world rendered — voxel sectors and Babylon meshes are live.");
  window.__VLOX_MINIMAL__ = { ready: true, report };
  window.__VLOX_SCENE__ = scene;
  window.__VLOX_ENGINE__ = engine;
}

window.__VLOX_MINIMAL__ = { ready: false, report };
startUpstreamMinimal().catch((error) => {
  console.error("Upstream Vlox Minimal failed:", error);
  report.result = "failed";
  report.error = error?.stack || String(error);
  setStatus(`Vlox startup failed: ${error?.message || error}`);
  window.__VLOX_MINIMAL__ = { ready: false, report };
});
