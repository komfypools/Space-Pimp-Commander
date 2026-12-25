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
        radii: { render: 8, generation: 12, max: 16 },
      });
      await WorldSimulation.Procedures.InitalLoad({
        genData: { position, renderRadius: 8, generationRadius: 12, maxRadius: 16 },
      });
      sendStatus("initial-load-completed");
      const generator = WorldSimulation.createGenerator({
        position, renderRadius: 8, generationRadius: 12, maxRadius: 16,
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
  Threads.registerTask("debug-world-state", () => {
    const lut = VoxelLUT;
    const lutKeys = lut && typeof lut === "object" ? Object.keys(lut) : [];
    const registry = lut?.voxelNameToIdMap;
    const registryType = registry == null ? String(registry) : Object.prototype.toString.call(registry);
    const voxelId = registry && typeof registry.get === "function"
      ? registry.get("dve_box") ?? null
      : null;
    const dimension = WorldSimulation.getDimension(0);
    const activeSectors = dimension?.activeSectors;
    return {
      voxel_registered: voxelId !== null,
      voxel_id: voxelId,
      voxel_lut_keys: lutKeys,
      voxel_registry_type: registryType,
      voxel_registry_keys: registry && typeof registry.keys === "function"
        ? Array.from(registry.keys()).slice(0, 32)
        : [],
      active_sector_count: Array.isArray(activeSectors?._sectors)
        ? activeSectors._sectors.length
        : Array.isArray(activeSectors)
          ? activeSectors.length
          : 0,
      generator_count: WorldSimulation._generators.length,
    };
  });
}
startWorldWorker().catch((error) => setTimeout(() => { throw error; }));
