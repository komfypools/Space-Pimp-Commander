import { StartGenerator } from "@divinevoxel/vlox/Init/StartGenerator";
import { WorldGen } from "./WorldGen.js";
import { WorldGeneration } from "@divinevoxel/vlox/Tasks/WorldGeneration/WorldGeneration";

async function startGeneratorWorker() {
  const gen = new WorldGen();
  WorldGeneration.setWorldGen(gen);
  gen.init();
  await StartGenerator({});
}
startGeneratorWorker().catch((error) => setTimeout(() => { throw error; }));
