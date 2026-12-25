import { StartWorld } from "@divinevoxel/vlox/Init/StartWorld";
import { WorldSimulation } from "@divinevoxel/vlox/WorldSimulation";
import { TickInterval } from "@divinevoxel/vlox/Util/TickInterval";
import { Threads } from "@amodx/threads";
import { VoxelLUT } from "@divinevoxel/vlox/Voxels/Data/VoxelLUT";

// Worker.name is supplied by the parent; the worker entry URL remains static
// so Vite can emit and rewrite it as a production worker chunk.
const workerProfile = self.name || "official";
const radiusProfiles = {
  "terrain-heightmap": { renderRadius: 96, generationRadius: 192, maxRadius: 256 },
  "small-render-radius": { renderRadius: 8, generationRadius: 250, maxRadius: 300 },
  "small-generation-radius": { renderRadius: 150, generationRadius: 12, maxRadius: 300 },
  "small-max-radius": { renderRadius: 150, generationRadius: 250, maxRadius: 16 },
  "medium-render-radius": { renderRadius: 64, generationRadius: 250, maxRadius: 300 },
  "medium-generation-radius": { renderRadius: 150, generationRadius: 128, maxRadius: 300 },
  "medium-max-radius": { renderRadius: 150, generationRadius: 250, maxRadius: 192 },
  "balanced-96-160-224": { renderRadius: 96, generationRadius: 160, maxRadius: 224 },
  "balanced-96-192-256": { renderRadius: 96, generationRadius: 192, maxRadius: 256 },
  "balanced-128-192-256": { renderRadius: 128, generationRadius: 192, maxRadius: 256 },
  "balanced-96-128-192": { renderRadius: 96, generationRadius: 128, maxRadius: 192 },
};
const worldRadii = radiusProfiles[workerProfile] || { renderRadius: 150, generationRadius: 250, maxRadius: 300 };

async function startWorldWorker() {
  const DVEW = await StartWorld();
  WorldSimulation.init({
    parent: DVEW.threads.parent,
    meshers: DVEW.threads.meshers,
    generators: DVEW.threads.generators,
  });
  const tickInterval = new TickInterval(() => WorldSimulation.tick(), 50);

  Threads.registerTask("start-world", async () => {
    const position = { x: 0, y: 0, z: 0 };
    WorldSimulation.doTickUpdates = false;
    await WorldSimulation.Procedures.InitalLoad({
      genData: { position, ...worldRadii },
    });
    const generator = WorldSimulation.createGenerator({
      position, ...worldRadii,
    });
    WorldSimulation.addGenerator(generator);
    tickInterval.start();
    if (workerProfile === "custom-task-result") {
      return [{ stage: "tick-loop-started", generator_count: WorldSimulation._generators.length, dimension_id: 0 }];
    }
  });

  // Test-only readout; the official minimal demo does not need this task.
  Threads.registerTask("debug-world-state", () => {
    const registry = VoxelLUT.voxelNametoIdMap;
    const voxelId = registry?.get("dve_box") ?? null;
    const dimension = WorldSimulation.getDimension(0);
    const activeSectors = dimension?.activeSectors;
    return [{
      voxel_registered: voxelId !== null,
      voxel_id: voxelId,
      active_sector_count: activeSectors?._sectors?.length ?? 0,
      generator_count: WorldSimulation._generators.length,
      dimension_tick: dimension?.getTick?.() ?? null,
    }];
  });
}
startWorldWorker().catch((error) => setTimeout(() => { throw error; }));
