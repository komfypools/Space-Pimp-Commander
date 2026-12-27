import { StartGenerator } from "@divinevoxel/vlox/Init/StartGenerator";
import { WorldGen } from "./WorldGen.js";
import { WorldGeneration } from "@divinevoxel/vlox/Tasks/WorldGeneration/WorldGeneration";

async function startGeneratorWorker() {
  self.__spcGeneratorReady = { name: self.name, started: false };
  const gen = new WorldGen();
  WorldGeneration.setWorldGen(gen);
  gen.init();
  await StartGenerator({});
  self.__spcGeneratorReady.started = true;
}
startGeneratorWorker().catch((error) => setTimeout(() => { throw error; }));
