import {
  Engine,
  Scene,
  Vector3,
  HemisphericLight,
  FreeCamera,
  Tools,
} from "@babylonjs/core";
import InitDVErenderer from "@divinevoxel/vlox-babylon/Init/Classic/InitDVEBRClassic";
import { StartRenderer } from "@divinevoxel/vlox/Init/StartRenderer";
import { InitSkybox } from "@divinevoxel/vlox-babylon/Init/Skybox/InitSkybox";

const status = document.getElementById("status");
const view = document.getElementById("view");
const setStatus = (message) => { status.textContent = message; };

async function startUpstreamMinimal() {
  const canvas = document.createElement("canvas");
  canvas.id = "render-canvas";
  view.replaceChildren(canvas);

  // Mirrors DivineVoxelEngine/demos/VloxMinimal/src/App.ts.
  const halfThreads = Math.ceil((navigator.hardwareConcurrency - 3) / 2);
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
      setStatus(`Vlox ${role} worker error: ${event.message || "worker failed"}`);
    });
    worker.addEventListener("messageerror", () => {
      setStatus(`Vlox ${role} worker message could not be decoded.`);
    });
  }

  const engine = new Engine(canvas, false, {
    alpha: true,
    premultipliedAlpha: false,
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

  setStatus("Initializing Vlox with the official worker set…");
  await StartRenderer({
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

  InitSkybox({ renderer });
  const camera = new FreeCamera("", new Vector3(-1, 64, -1), scene);
  camera.setTarget(new Vector3(8, 0, 8));
  camera.speed = 2;
  camera.maxZ = 500;
  camera.minZ = 0.01;
  camera.fov = Tools.ToRadians(70);
  camera.attachControl(canvas, true);
  scene.activeCamera = camera;
  scene.collisionsEnabled = false;
  camera.inertia = 0.2;

  engine.runRenderLoop(() => scene.render());
  engine.resize();
  window.addEventListener("resize", () => engine.resize());

  setStatus("Renderer is live. Starting the upstream minimal voxel world…");
  // Match upstream: dispatch the initial world task after the render loop is running.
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
  DVER.threads.world.runTask("start-world", []);
  setStatus("Vlox world start requested. The world should now generate and render.");
}

startUpstreamMinimal().catch((error) => {
  console.error("Upstream Vlox Minimal failed:", error);
  setStatus(`Startup failed: ${error?.message || error}`);
});