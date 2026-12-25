import { StartWorld } from "@divinevoxel/vlox/Init/StartWorld";
import { WorldSimulation } from "@divinevoxel/vlox/WorldSimulation";
import { TickInterval } from "@divinevoxel/vlox/Util/TickInterval";
import { Threads } from "@amodx/threads";

async function startWorldContext() {
const DVEW = await StartWorld();
console.log("SPC Vlox world worker initialized");
WorldSimulation.init({
  parent: DVEW.threads.parent,
  meshers: DVEW.threads.meshers,
  generators: DVEW.threads.generators
});
const tickInterval = new TickInterval(() => WorldSimulation.tick(), 50);

Threads.registerTask("start-world", async () => {
  console.log("SPC Vlox start-world task received");
  const position = { x: 0, y: 0, z: 0 };
  WorldSimulation.doTickUpdates = false;
  await WorldSimulation.Procedures.InitialLoad({
    genData: { position, renderRadius: 150, generationRadius: 250, maxRadius: 300 }
  });
  console.log("SPC Vlox initial load complete");
  const generator = WorldSimulation.createGenerator({
    position, renderRadius: 150, generationRadius: 250, maxRadius: 300
  });
  WorldSimulation.addGenerator(generator);
  console.log("SPC Vlox generator attached");
  tickInterval.start();
});
}
startWorldContext().catch(error => { setTimeout(() => { throw error; }); });