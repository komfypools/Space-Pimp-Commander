import { StartWorld } from "@divinevoxel/vlox/Init/StartWorld";
import { WorldSimulation } from "@divinevoxel/vlox/WorldSimulation";
import { TickInterval } from "@divinevoxel/vlox/Util/TickInterval";
import { Threads } from "@amodx/threads";

const workerProfile = self.name || "official";
const radiusProfiles = {
  "procedural-island": { renderRadius: 128, generationRadius: 160, maxRadius: 192 },
  "terrain-heightmap": { renderRadius: 96, generationRadius: 192, maxRadius: 256 },
  "small-render-radius": { renderRadius: 8, generationRadius: 250, maxRadius: 300 },
  "small-generation-radius": { renderRadius: 150, generationRadius: 12, maxRadius: 300 },
  "small-max-radius": { renderRadius: 150, generationRadius: 250, maxRadius: 16 },
  "medium-render-radius": { renderRadius: 64, generationRadius: 250, maxRadius: 300 },
  "medium-generation-radius": { renderRadius: 150, generationRadius: 128, maxRadius: 300 },
  "medium-max-radius": { renderRadius: 150, generationRadius: 192, maxRadius: 192 },
  "balanced-96-160-224": { renderRadius: 96, generationRadius: 160, maxRadius: 224 },
  "balanced-96-192-256": { renderRadius: 96, generationRadius: 192, maxRadius: 256 },
  "balanced-128-192-256": { renderRadius: 128, generationRadius: 192, maxRadius: 256 },
  "balanced-96-128-192": { renderRadius: 96, generationRadius: 128, maxRadius: 192 },
};
const radii = radiusProfiles[workerProfile] || { renderRadius: 150, generationRadius: 250, maxRadius: 300 };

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
    await WorldSimulation.Procedures.InitalLoad({ genData: { position, ...radii } });
    const generator = WorldSimulation.createGenerator({ position, ...radii });
    WorldSimulation.addGenerator(generator);
    tickInterval.start();
  });

  // Kept separate from Vlox's own startup handshake so the page can inspect
  // world state without importing extra runtime modules into this worker.
  Threads.registerTask("debug-world-state", () => {
    const dimension = WorldSimulation.getDimension(0);
    const activeSectors = dimension?.activeSectors;
    const sectors = activeSectors?._sectors ?? [];
    return [{
      sector_bounds: WorldSpaces.sector.bounds,
      section_bounds: WorldSpaces.section.bounds,
      active_sector_count: sectors.length,
      generating_sector_count: sectors.filter((sector) => sector.generating).length,
      full_neighbor_sector_count: sectors.filter((sector) => sector.fullNeighbors).length,
      gen_all_done_sector_count: sectors.filter((sector) => sector._genAllDone).length,
      generator_count: WorldSimulation._generators.length,
      generator_radii: WorldSimulation._generators.map((generator) => ({
        render: generator._renderCircle.radius,
        generation: generator._genCircle.radius,
        max: generator._maxCircle.radius,
      })),
      task_status: WorldSimulation.logTasks(),
      dimension_tick: dimension?.getTick?.() ?? null,
    }];
  });
}
startWorldWorker().catch((error) => setTimeout(() => { throw error; }));
