import { StartWorld } from "@divinevoxel/vlox/Init/StartWorld";
import { WorldSimulation } from "@divinevoxel/vlox/WorldSimulation";
import { TickInterval } from "@divinevoxel/vlox/Util/TickInterval";
import { Threads } from "@amodx/threads";
import { VoxelLUT } from "@divinevoxel/vlox/Voxels/Data/VoxelLUT";

let worldTaskError = null;
const worldTaskStages = [];

async function startWorldContext() {
  const DVEW = await StartWorld();
  console.log("SPC Vlox world worker initialized");
  WorldSimulation.init({
    parent: DVEW.threads.parent,
    meshers: DVEW.threads.meshers,
    generators: DVEW.threads.generators
  });
  Threads.registerTask("debug-world-state", () => {
    const dimension = WorldSimulation.getDimension(0);
    return {
      active_sector_count: dimension?.activeSectors?._sectors?.length ?? 0,
      generator_count: WorldSimulation._generators.length,
      voxel_registered: (VoxelLUT.voxelNameToIdMap?.has("spc_test_block") ?? false),
      voxel_id: (VoxelLUT.voxelNameToIdMap?.get("spc_test_block") ?? null),
      task_error: worldTaskError,
      task_stages: worldTaskStages,
      task_counts: WorldSimulation.logTasks(),
      do_build_update: WorldSimulation.doBuildUpdate,
      do_tick_updates: WorldSimulation.doTickUpdates
    };
  });
  const tickInterval = new TickInterval(() => WorldSimulation.tick(), 50);

  Threads.registerTask("start-world", async () => {
    try {
      worldTaskStages.push("start-world-received");
      console.log("SPC Vlox start-world task received");
      const position = { x: 0, y: 0, z: 0 };
      WorldSimulation.doTickUpdates = false;
      const initialLoad = WorldSimulation.Procedures.InitialLoad || WorldSimulation.Procedures.InitalLoad;
      if (typeof initialLoad !== "function") throw new Error("Vlox InitialLoad/InitalLoad API is unavailable");
      worldTaskStages.push("initial-load-api:" + (WorldSimulation.Procedures.InitialLoad ? "InitialLoad" : "InitalLoad"));
      await initialLoad({
        genData: { position, renderRadius: 32, generationRadius: 48, tickRadius: 32, maxRadius: 64 }
      });
      worldTaskStages.push("initial-load-complete");
      console.log("SPC Vlox initial load complete");
      const generator = WorldSimulation.createGenerator({
        position, renderRadius: 32, generationRadius: 48, tickRadius: 32, maxRadius: 64
      });
      WorldSimulation.addGenerator(generator);
      WorldSimulation.doTickUpdates = true;
      WorldSimulation.doBuildUpdate = true;
      WorldSimulation.tick();
      console.log("SPC Vlox generator attached and first tick executed");
      const dimension = WorldSimulation.getDimension(0);
      console.log("SPC Vlox simulation diagnostics", JSON.stringify({
        active_sectors: dimension?.activeSectors?._sectors?.length ?? 0,
        generator_count: WorldSimulation._generators.length,
        voxel_registered: (VoxelLUT.voxelNameToIdMap?.has("spc_test_block") ?? false),
        voxel_id: (VoxelLUT.voxelNameToIdMap?.get("spc_test_block") ?? null),
        task_counts: WorldSimulation.logTasks(),
        do_build_update: WorldSimulation.doBuildUpdate,
        do_tick_updates: WorldSimulation.doTickUpdates
      }));
      tickInterval.start();
      worldTaskStages.push("tick-interval-started");
    } catch (error) {
      worldTaskError = error?.stack || String(error);
      console.error("SPC Vlox world task failed", worldTaskError);
      throw error;
    }
  });
}
startWorldContext().catch(error => { setTimeout(() => { throw error; }); });
