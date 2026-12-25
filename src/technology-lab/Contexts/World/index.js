import { StartWorld } from "@divinevoxel/vlox/Init/StartWorld";
import { WorldSimulation } from "@divinevoxel/vlox/WorldSimulation";
import { TickInterval } from "@divinevoxel/vlox/Util/TickInterval";
import { Threads } from "@amodx/threads";
import { VoxelLUT } from "@divinevoxel/vlox/Voxels/Data/VoxelLUT";

async function startWorldContext() {
  const DVEW = await StartWorld();
  WorldSimulation.init({
    parent: DVEW.threads.parent,
    meshers: DVEW.threads.meshers,
    generators: DVEW.threads.generators,
  });
  const tickInterval = new TickInterval(() => WorldSimulation.tick(), 50);

  Threads.registerTask("debug-world-state", () => {
    return {
      voxel_registered: VoxelLUT.voxelNameToIdMap.has("dve_box"),
      voxel_id: VoxelLUT.voxelNameToIdMap.get("dve_box") ?? null,
      active_sector_count: WorldSimulation.getDimension(0)?.activeSectors?._sectors?.length ?? 0,
      generator_count: WorldSimulation._generators.length,
      task_counts: WorldSimulation.logTasks(),
    };
  });

  Threads.registerTask("start-world", async () => {
    const position = { x: 0, y: 0, z: 0 };
    WorldSimulation.doTickUpdates = false;
    const initialLoad = WorldSimulation.Procedures.InitalLoad;
    if (typeof initialLoad !== "function") {
      throw new Error("Official Vlox InitalLoad procedure is unavailable");
    }
    await initialLoad({
      genData: {
        position,
        renderRadius: 32,
        generationRadius: 48,
        maxRadius: 64,
      },
    });
    const generator = WorldSimulation.createGenerator({
      position,
      renderRadius: 32,
      generationRadius: 48,
      maxRadius: 64,
    });
    WorldSimulation.addGenerator(generator);
    tickInterval.start();
  });
}
startWorldContext().catch((error) => {
  setTimeout(() => { throw error; });
});
