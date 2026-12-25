import "./lab.css";
import * as BABYLON from "@babylonjs/core";
import InitDVEBRClassic from "@divinevoxel/vlox-babylon/Init/Classic/InitDVEBRClassic";
import { InitSkybox } from "@divinevoxel/vlox-babylon/Init/Skybox/InitSkybox";
import { StartRenderer } from "@divinevoxel/vlox/Init/StartRenderer";

const $ = (id) => document.getElementById(id);

$("restartVlox")?.addEventListener("click", () => window.location.reload());
$("copyVloxReport")?.addEventListener("click", async () => {
  const text = JSON.stringify(window.__VLOX_TEST__?.report || report, null, 2);
  try {
    await navigator.clipboard.writeText(text);
    $("vloxState").textContent = "Diagnostics copied to clipboard";
  } catch (error) {
    $("vloxState").textContent = "Clipboard unavailable; select and copy the report below";
  }
});
const report = {
  qualification: "official-vlox-minimal-dve_box",
  upstream_reference: "DivineVoxelEngine/demos/VloxMinimal/src/App.ts",
  vlox_version: "0.0.86",
  vlox_babylon_version: "0.0.65",
  shared_memory: false,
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

  // Qualification baseline deliberately uses one worker per role. Hardware
  // concurrency scaling belongs in a later throughput benchmark, not this
  // minimal correctness test.
  const cores = navigator.hardwareConcurrency || null;
  const halfThreads = 1;
  const worldWorker = new Worker(
    new URL("./Contexts/World/index.js", import.meta.url),
    { type: "module" },
  );
  const mesherWorkers = Array.from(
    { length: halfThreads },
    () => new Worker(new URL("./Contexts/Mesher/index.js", import.meta.url), { type: "module" }),
  );
  const generatorWorkers = Array.from(
    { length: halfThreads },
    () => new Worker(new URL("./Contexts/Generator/index.js", import.meta.url), { type: "module" }),
  );
  for (const [kind, worker] of [
    ["world", worldWorker],
    ...mesherWorkers.map((worker) => ["mesher", worker]),
    ...generatorWorkers.map((worker) => ["generator", worker]),
  ]) {
    worker.addEventListener("error", (event) => {
      workerErrors.push({ kind, message: event.message, filename: event.filename, line: event.lineno });
      report.worker_errors = workerErrors;
      stage("worker-error", workerErrors[workerErrors.length - 1]);
    });
    worker.addEventListener("messageerror", () => {
      workerErrors.push({ kind, message: "worker message deserialization failed" });
      report.worker_errors = workerErrors;
      stage("worker-message-error", workerErrors[workerErrors.length - 1]);
    });
  }
  report.workers = { world: 1, mesher: mesherWorkers.length, generator: generatorWorkers.length, hardware_concurrency: cores, worker_policy: "one-per-role-baseline" };
  stage("workers-created", report.workers);

  const textureData = [{
    id: "dve_box",
    base64: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABWElEQVQ4jV2TPU7EQAyFnVHEIqBhQQIKFAp+WnKH7bbiJpyMjo47gOj4KYgoAAmWZkGEgkHfLG/wxFI0jv38/MZOqsnpdXzr7m2j2TdO2efsxlbGR0Vcvo8FHMBK4GO77TSdnlQmLFbLUaEHqevj5XmRm78/ZD8rQC7nTzWy5aWYCcmTI06MZ219759AxRhnczyx15cud/fdIJFa5YKAso+nuzwDuofYL4CxT51FQo73RMAdJXl158AU4ypenYgg13WCugnQXV1kuV/fVTmw2Nt4+7DYUgCoQQ5NxUj1RNoQTcPmVpOSEGm6dFKhDJ/us+fbQmkgQAHTRwWEkqeuWitYuoqYfNWenEXtn2JAkqf4UI2/WhoiIFRo/1KAQepNKsGjrPYfCdfwtlhhLIdYjVKjpp2mVScFAGBlMBoOBf4/8YPlEa7W+uZ/W6BQX5lAdOV9+Mubmf0CC34HxeK/tr0AAAAASUVORK5CYII=",
  }];
  const voxels = [{
    id: "dve_box",
    properties: {
      dve_model_data: {
        id: "dve_simple_cube",
        modSchema: [],
        modRelationSchema: [],
        inputs: { "*": { texture: "dve_box" } },
      },
    },
  }];

  try {
    setState("Initializing official Vlox Babylon renderer…");
    const renderer = await InitDVEBRClassic({
      textureTypes: [],
      substances: [],
      scene,
      textureData,
    });
    stage("babylon-renderer-initialized", { renderer: renderer.constructor?.name || "unknown" });
    renderer.sceneOptions.levels.sunLevel = 1;

    setState("Starting Vlox worker synchronization…");
    let latestProgress = {};
    const DVER = await Promise.race([
      StartRenderer({
        renderer,
        worldWorker,
        mesherWorkers,
        generatorWorkers,
        voxels,
        memoryAndCPU: { useSharedMemory: false },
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
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error(
        "StartRenderer timed out; last progress=" + JSON.stringify(latestProgress) +
        "; worker errors=" + JSON.stringify(workerErrors),
      )), 45000)),
    ]);
    stage("vlox-start-renderer-resolved");

    setState("Starting minimal world…");
    // start-world is a one-shot initialization task: it awaits initial
    // generation, creates/registers the generator, starts the independent
    // tick interval, and then returns. Await it before sending diagnostics;
    // worker task messages are serialized, so polling another task while
    // initial generation is running can queue behind it.
    const startupState = await Promise.race([
      DVER.threads.world.runTaskAsync("start-world", []),
      new Promise((_, reject) => setTimeout(() => reject(new Error(
        "start-world initialization timed out after 90000ms; worker errors=" +
        JSON.stringify(workerErrors)
      )), 90000)),
    ]);
    stage("world-start-task-completed", { startup_state: startupState });
    if (startupState?.stage === "start-world-error") {
      throw new Error("World worker initialization failed: " + startupState.message);
    }

    InitSkybox({ renderer });
    // WorldGen places the test plane at y=60. Frame that actual generated
    // elevation from outside the 16x16 starter patch (rather than aiming at y=0).
    const camera = new BABYLON.FreeCamera("", new BABYLON.Vector3(32, 88, -34), scene);
    camera.setTarget(new BABYLON.Vector3(8, 60, 8));
    camera.speed = 2;
    camera.maxZ = 500;
    camera.minZ = 0.01;
    camera.fov = BABYLON.Tools.ToRadians(70);
    camera.attachControl(canvas, true);
    scene.activeCamera = camera;
    scene.collisionsEnabled = false;
    camera.inertia = 0.2;
    engine.runRenderLoop(() => scene.render());
    stage("babylon-render-loop-started");

    const worldDeadline = performance.now() + 10000;
    let worldState = null;
    let worldStateError = null;
    while (performance.now() < worldDeadline) {
      try {
        worldState = await Promise.race([
          DVER.threads.world.runTaskAsync("debug-world-state", []),
          new Promise((_, reject) => setTimeout(
            () => reject(new Error("debug-world-state task timed out after 2500ms")),
            2500,
          )),
        ]);
        if (worldState?.active_sector_count > 0 && worldState?.generator_count > 0) break;
      } catch (error) {
        worldStateError = String(error);
      }
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    if (!worldState?.active_sector_count || !worldState?.generator_count) {
      throw new Error("World did not become active; last state=" + JSON.stringify(worldState) +
        "; diagnostic error=" + worldStateError + "; worker errors=" + JSON.stringify(workerErrors));
    }
    stage("world-state-ready", worldState);

    const isVoxelMesh = (mesh) =>
      mesh.name?.toLowerCase() !== "skybox" &&
      mesh.material?.name?.toLowerCase() !== "skybox";
    const renderDeadline = performance.now() + 20000;
    let voxelMeshes = [];
    while (performance.now() < renderDeadline) {
      voxelMeshes = scene.meshes.filter(isVoxelMesh).filter(
        (mesh) => (mesh.getTotalVertices?.() || 0) > 0,
      );
      if (voxelMeshes.length > 0) break;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }

    report.world_state = worldState;
    report.scene_mesh_count = scene.meshes.length;
    report.rendered_mesh_count = voxelMeshes.length;
    report.rendered_vertex_count = voxelMeshes.reduce((sum, mesh) => sum + (mesh.getTotalVertices?.() || 0), 0);
    report.active_mesh_count = scene.getActiveMeshes().length;
    report.mesh_bounds = voxelMeshes.map((mesh) => {
      mesh.computeWorldMatrix(true);
      const bounds = mesh.getBoundingInfo().boundingBox;
      return {
        name: mesh.name,
        enabled: mesh.isEnabled(),
        visible: mesh.isVisible,
        min: bounds.minimumWorld.asArray(),
        max: bounds.maximumWorld.asArray(),
        vertices: mesh.getTotalVertices(),
        material: mesh.material?.name || null,
      };
    });
    report.worker_errors = workerErrors;
    stage("rendered-world-sample", {
      world_state: report.world_state,
      meshes: report.rendered_mesh_count,
      vertices: report.rendered_vertex_count,
      active_meshes: report.active_mesh_count,
      mesh_bounds: report.mesh_bounds,
      worker_errors: workerErrors,
    });

    if (!report.world_state?.voxel_registered) throw new Error("Official dve_box voxel was not present in the world worker LUT.");
    if (!report.rendered_mesh_count || !report.rendered_vertex_count) {
      throw new Error("Vlox world has active sectors but produced no non-skybox voxel mesh. " +
        "Inspect active-sector diagnostics and worker task state.");
    }
    report.result = "ready";
    setState("Official Vlox baseline rendered", "dve_box registered and Babylon geometry created");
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
