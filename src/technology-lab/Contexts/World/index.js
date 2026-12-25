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
    const position = { x: 0, y: 0, z: 0 };
    try {
      WorldSimulation.doTickUpdates = false;
      await WorldSimulation.Procedures.InitalLoad({
        genData: { position, renderRadius: 8, generationRadius: 12, maxRadius: 16 },
      });
      const generator = WorldSimulation.createGenerator({
        position, renderRadius: 8, generationRadius: 12, maxRadius: 16,
      });
      WorldSimulation.addGenerator(generator);
      tickInterval.start();
      // @amodx/threads task handlers must return [data, transferables?].
      // A raw object is treated as no task result by the message protocol.
      return [{
        stage: "tick-loop-started",
        generator_count: WorldSimulation._generators.length,
        dimension_id: 0,
      }];
    } catch (error) {
      return [{
        stage: "start-world-error",
        message: error?.message || String(error),
        stack: error?.stack || null,
      }];
    }
  });
  Threads.registerTask("debug-world-state", () => {
    const registry = VoxelLUT.voxelNametoIdMap;
    const voxelId = registry?.get("dve_box") ?? null;
    const dimension = WorldSimulation.getDimension(0);
    const activeSectors = dimension?.activeSectors;
    return [{
      voxel_registered: voxelId !== null,
      voxel_id: voxelId,
      voxel_lut_keys: Object.keys(VoxelLUT),
      voxel_registry_type: registry == null ? String(registry) : Object.prototype.toString.call(registry),
      voxel_registry_keys: registry && typeof registry.keys === "function"
        ? Array.from(registry.keys()).slice(0, 32)
        : [],
      active_sector_count: activeSectors?._sectors?.length ?? 0,
      active_sector_samples: activeSectors?._sectors?.slice?.(0, 3).map((sector) => ({
        keys: Object.keys(sector || {}),
        position: sector?.position || sector?.origin || null,
        state: sector?.state ?? null,
        section_count: sector?.sections?.length ?? sector?._sections?.length ?? null,
        section_keys: Object.keys(sector?.sections?.[0] || sector?._sections?.[0] || {}),
      })) ?? [],
      generator_count: WorldSimulation._generators.length,
      dimension_tick: dimension?.getTick?.() ?? null,
    }];
  });
}
startWorldWorker().catch((error) => setTimeout(() => { throw error; }));
