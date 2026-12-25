import "./lab.css";
import * as BABYLON from "@babylonjs/core";
import InitDVEBRClassic from "@divinevoxel/vlox-babylon/Init/Classic/InitDVEBRClassic";
import { StartRenderer } from "@divinevoxel/vlox/Init/StartRenderer";

const $ = (id) => document.getElementById(id);
const report = {
  qualification: "official-minimal-dve_box",
  stack: "Babylon.js + @divinevoxel/vlox + @divinevoxel/vlox-babylon",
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

async function start() {
  const canvas = $("vloxCanvas");
  const engine = new BABYLON.Engine(canvas, true, {
    preserveDrawingBuffer: true,
    stencil: true,
    antialias: true,
  });
  const scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.035, 0.07, 0.095, 1);
  const camera = new BABYLON.ArcRotateCamera(
    "camera",
    -Math.PI / 3,
    Math.PI / 3,
    28,
    new BABYLON.Vector3(8, 60, 8),
    scene,
  );
  camera.attachControl(canvas, true);
  camera.lowerRadiusLimit = 5;
  camera.upperRadiusLimit = 100;
  new BABYLON.HemisphericLight("ambient", new BABYLON.Vector3(0, 1, 0), scene);
  engine.runRenderLoop(() => scene.render());
  window.addEventListener("resize", () => engine.resize());
  stage("babylon-scene-created", { babylon_version: BABYLON.Engine.Version });

  const worldWorker = new Worker(
    new URL("./Contexts/World/index.js", import.meta.url),
    { type: "module" },
  );
  const cores = navigator.hardwareConcurrency || 4;
  const halfThreads = Math.max(1, Math.ceil((cores - 3) / 2));
  const mesherWorkers = Array.from(
    { length: halfThreads },
    () => new Worker(new URL("./Contexts/Mesher/index.js", import.meta.url), { type: "module" }),
  );
  const generatorWorkers = Array.from(
    { length: halfThreads },
    () => new Worker(new URL("./Contexts/Generator/index.js", import.meta.url), { type: "module" }),
  );
  const workerErrors = [];
  for (const [kind, worker] of [
    ["world", worldWorker],
    ...mesherWorkers.map((worker) => ["mesher", worker]),
    ...generatorWorkers.map((worker) => ["generator", worker]),
  ]) {
    worker.addEventListener("error", (event) => workerErrors.push({
      kind,
      message: event.message,
      filename: event.filename,
      line: event.lineno,
    }));
    worker.addEventListener("messageerror", () => workerErrors.push({
      kind,
      message: "worker message deserialization failed",
    }));
  }
  report.workerErrors = workerErrors;
  report.workers = {
    world: 1,
    mesher: mesherWorkers.length,
    generator: generatorWorkers.length,
    hardware_concurrency: navigator.hardwareConcurrency || null,
  };
  stage("module-workers-created", report.workers);

  // These IDs and model fields intentionally match the official Getting Started example.
  const textureData = [{
    id: "dve_box",
    base64: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADUlEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC",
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
    scene.onBeforeRenderObservable.add(() => renderer.beforeRender?.());
    stage("vlox-babylon-renderer-created", {
      renderer_type: renderer.constructor?.name || "unknown",
    });

    setState("Starting clean Vlox worker runtime…");
    const DVER = await Promise.race([
      StartRenderer({
        renderer,
        worldWorker,
        mesherWorkers,
        generatorWorkers,
        voxels,
        memoryAndCPU: { useSharedMemory: false },
      }),
      new Promise((_, reject) => setTimeout(
        () => reject(new Error("Vlox StartRenderer timed out. Worker errors: " + JSON.stringify(workerErrors))),
        30000,
      )),
    ]);
    stage("vlox-start-renderer-resolved");

    // runTask is fire-and-forget; runTaskAsync waits for the registered task to finish.
    await Promise.race([
      DVER.threads.world.runTaskAsync("start-world", []),
      new Promise((_, reject) => setTimeout(
        () => reject(new Error("Vlox world initialization timed out. Worker errors: " + JSON.stringify(workerErrors))),
        60000,
      )),
    ]);
    stage("world-generation-task-completed");

    report.world_state = await DVER.threads.world.runTaskAsync("debug-world-state", []);
    stage("world-simulation-state", report.world_state);

    const renderDeadline = performance.now() + 20000;
    while (
      (scene.meshes.length === 0 || scene.meshes.every((mesh) => (mesh.getTotalVertices?.() || 0) === 0)) &&
      performance.now() < renderDeadline
    ) {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    report.rendered_mesh_count = scene.meshes.length;
    report.rendered_vertex_count = scene.meshes.reduce(
      (sum, mesh) => sum + (mesh.getTotalVertices?.() || 0),
      0,
    );
    report.active_mesh_count = scene.getActiveMeshes().length;
    report.worker_errors = workerErrors;
    stage("rendered-world-sample", {
      meshes: report.rendered_mesh_count,
      vertices: report.rendered_vertex_count,
      active_meshes: report.active_mesh_count,
      worker_errors: workerErrors,
    });
    console.log("VLOX_MINIMAL_DIAGNOSTICS", JSON.stringify(report));

    if (!report.world_state?.voxel_registered) {
      throw new Error("Official dve_box voxel was not present in the world worker LUT.");
    }
    if (report.rendered_mesh_count === 0 || report.rendered_vertex_count === 0) {
      throw new Error("Official dve_box baseline produced no Babylon geometry.");
    }
    setState("Official Vlox baseline rendered", "dve_box registered and Babylon geometry created");
    report.result = "ready";
    $("vloxReport").textContent = JSON.stringify(report, null, 2);
    window.__VLOX_TEST__ = { ready: true, report };
  } catch (error) {
    report.result = "failed";
    report.error = error?.stack || String(error);
    $("vloxReport").textContent = JSON.stringify(report, null, 2);
    setState("Vlox baseline failed", error?.message || String(error));
    window.__VLOX_TEST__ = { ready: false, report };
    throw error;
  }
}
start().catch(() => {});
