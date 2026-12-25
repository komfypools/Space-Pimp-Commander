import { StartWorld } from "@divinevoxel/vlox/Init/StartWorld";
import { WorldSimulation } from "@divinevoxel/vlox/WorldSimulation";
import { TickInterval } from "@divinevoxel/vlox/Util/TickInterval";
import { Threads } from "@amodx/threads";
import { VoxelLUT } from "@divinevoxel/vlox/Voxels/Data/VoxelLUT";

async function startWorldWorker() {
  const DVEW = await StartWorld();
  WorldSimulation.init({
    parent: DVEW.threads.parent,
    meshers: DVEW.threads.meshers,
    generators: DVEW.threads.generators,
  });
  const tickInterval = new TickInterval(() => WorldSimulation.tick(), 50);
  Threads.registerTask("start-world", async () => {
    const sendStatus = (stage, detail = {}) => self.postMessage({
      __vlox_world_status: true, stage, at: performance.now(), ...detail,
    });
    const position = { x: 0, y: 0, z: 0 };
    try {
      WorldSimulation.doTickUpdates = false;
      sendStatus("initial-load-started", {
        radii: { render: 32, generation: 48, max: 64 },
      });
      await WorldSimulation.Procedures.InitalLoad({
        genData: { position, renderRadius: 32, generationRadius: 48, maxRadius: 64 },
      });
      sendStatus("initial-load-completed");
      const generator = WorldSimulation.createGenerator({
        position, renderRadius: 32, generationRadius: 48, maxRadius: 64,
      });
      WorldSimulation.addGenerator(generator);
      sendStatus("generator-added", {
        generator_count: WorldSimulation._generators.length,
      });
      tickInterval.start();
      sendStatus("tick-loop-started");
    } catch (error) {
      sendStatus("start-world-error", {
        message: error?.message || String(error),
        stack: error?.stack || null,
      });
      throw error;
    }
  });
  Threads.registerTask("debug-world-state", () => ({
    voxel_registered: VoxelLUT.voxelNameToIdMap.has("dve_box"),
    voxel_id: VoxelLUT.voxelNameToIdMap.get("dve_box") ?? null,
    active_sector_count: WorldSimulation.getDimension(0)?.activeSectors?._sectors?.length ?? 0,
    generator_count: WorldSimulation._generators.length,
  }));
}
startWorldWorker().catch((error) => setTimeout(() => { throw error; }));
