import * as pc from "playcanvas";

const canvas = document.getElementById("playcanvasCanvas");
const status = document.getElementById("status");
const reportNode = document.getElementById("report");
const backendNode = document.getElementById("backend");
const fpsNode = document.getElementById("fps");
const avgNode = document.getElementById("avg");
const objectsNode = document.getElementById("objects");

const report = {
  engine: "PlayCanvas",
  version: pc.version,
  requestedBackend: "WebGPU with automatic WebGL2 fallback",
  scene: { grid: "21x21", animatedBoxes: 441 },
  startedAt: new Date().toISOString(),
  samples: [],
  result: "starting"
};

async function startPlayCanvasBenchmark() {
try {
  status.textContent = "Creating graphics device…";
  const device = await pc.createGraphicsDevice(canvas, {
    deviceTypes: [pc.DEVICETYPE_WEBGPU]
  });
  device.maxPixelRatio = Math.min(window.devicePixelRatio || 1, 2);

  const options = new pc.AppOptions();
  options.graphicsDevice = device;
  options.componentSystems = [
    pc.RenderComponentSystem,
    pc.CameraComponentSystem,
    pc.LightComponentSystem
  ];
  const app = new pc.AppBase(canvas);
  app.init(options);
  app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
  app.setCanvasResolution(pc.RESOLUTION_AUTO);
  app.scene.ambientLight = new pc.Color(0.34, 0.36, 0.4);

  const camera = new pc.Entity("benchmark-camera");
  camera.addComponent("camera", { clearColor: new pc.Color(0.055, 0.075, 0.095) });
  camera.setPosition(0, 18, 25);
  camera.lookAt(0, 0, 0);
  app.root.addChild(camera);

  const light = new pc.Entity("benchmark-light");
  light.addComponent("light", {
    type: "directional",
    color: new pc.Color(1, 0.96, 0.88),
    intensity: 1.25,
    castShadows: false
  });
  light.setEulerAngles(48, 28, 0);
  app.root.addChild(light);

  const boxes = [];
  const orange = new pc.Color(1, 0.42, 0.12);
  const violet = new pc.Color(0.36, 0.25, 0.92);
  for (let x = -10; x <= 10; x++) {
    for (let z = -10; z <= 10; z++) {
      const material = new pc.StandardMaterial();
      const blend = Math.min(1, Math.hypot(x, z) / 18);
      material.diffuse.lerp(orange, violet, blend);
      material.update();
      const box = new pc.Entity("box-" + x + "-" + z);
      box.addComponent("render", { type: "box", material });
      box.setPosition(x, 0, z);
      app.root.addChild(box);
      boxes.push(box);
    }
  }

  let time = 0;
  let frames = 0;
  let elapsed = 0;
  let sampleElapsed = 0;
  let sampleFrames = 0;
  const sampleDuration = 1000;
  app.on("update", dt => {
    time += dt;
    frames++;
    elapsed += dt;
    sampleElapsed += dt;
    sampleFrames++;
    for (const box of boxes) {
      const position = box.getPosition();
      const height = 0.7 + 1.8 * (0.5 + 0.5 * Math.sin(time * 2.2 - Math.hypot(position.x, position.z) * 0.32));
      box.setLocalScale(0.86, height, 0.86);
      box.setPosition(position.x, height * 0.5, position.z);
    }
    if (sampleElapsed >= sampleDuration) {
      const fps = sampleFrames / sampleElapsed;
      report.samples.push({ elapsed_s: Number(elapsed.toFixed(2)), fps: Number(fps.toFixed(2)) });
      fpsNode.textContent = fps.toFixed(1);
      avgNode.textContent = (frames / elapsed).toFixed(1);
      sampleElapsed = 0;
      sampleFrames = 0;
      reportNode.textContent = JSON.stringify(report, null, 2);
    }
  });

  // Measure browser-presented frame cadence independently of engine update callbacks.
  // This keeps the benchmark HUD alive even when an engine build changes its update event wiring.
  let rafFrames = 0;
  let rafWindowStart = performance.now();
  let rafElapsedTotal = 0;
  let rafFramesTotal = 0;
  const sampleBrowserFrames = now => {
    rafFrames++;
    const windowElapsed = now - rafWindowStart;
    rafElapsedTotal += windowElapsed;
    rafFramesTotal += rafFrames;
    if (windowElapsed >= 1000) {
      const browserFps = rafFrames * 1000 / windowElapsed;
      fpsNode.textContent = browserFps.toFixed(1);
      avgNode.textContent = (rafFramesTotal * 1000 / rafElapsedTotal).toFixed(1);
      report.browserFrameRate = {
        measurement: "requestAnimationFrame cadence",
        latest_fps: Number(browserFps.toFixed(2)),
        average_fps: Number((rafFramesTotal * 1000 / rafElapsedTotal).toFixed(2))
      };
      reportNode.textContent = JSON.stringify(report, null, 2);
      rafFrames = 0;
      rafWindowStart = now;
    }
    requestAnimationFrame(sampleBrowserFrames);
  };

  app.start();
  requestAnimationFrame(sampleBrowserFrames);
  const backend = device.isWebGPU ? "WebGPU" : "WebGL2";
  backendNode.textContent = backend;
  objectsNode.textContent = String(boxes.length);
  report.backend = backend;
  report.result = "running";
  report.object_count = boxes.length;
  status.textContent = "PlayCanvas running — scene created and animated.";
  window.__PLAYCANVAS_BENCHMARK__ = { ready: true, report };
  reportNode.textContent = JSON.stringify(report, null, 2);
} catch (error) {
  report.result = "failed";
  report.error = error?.stack || String(error);
  status.textContent = "PlayCanvas startup failed: " + (error?.message || String(error));
  reportNode.textContent = JSON.stringify(report, null, 2);
  window.__PLAYCANVAS_BENCHMARK__ = { ready: false, report };
  throw error;
}
}

startPlayCanvasBenchmark();
