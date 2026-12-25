import { StartGenerator } from "@divinevoxel/vlox/Init/StartGenerator";
import { WorldGeneration } from "@divinevoxel/vlox/Tasks/WorldGeneration/WorldGeneration";
import { WorldGen } from "./WorldGen.js";

async function startGeneratorContext() {
  const generator = new WorldGen();
  WorldGeneration.setWorldGen(generator);
  generator.init();
  console.log("SPC Vlox generator worker initialized");
  await StartGenerator({});
  console.log("SPC Vlox generator started");
}
startGeneratorContext().catch(error => { setTimeout(() => { throw error; }); });