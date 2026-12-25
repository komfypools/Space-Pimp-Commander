import { StartGenerator } from "@divinevoxel/vlox/Init/StartGenerator";
import { WorldGeneration } from "@divinevoxel/vlox/Tasks/WorldGeneration/WorldGeneration";
import { WorldGen } from "./WorldGen.js";

const generator = new WorldGen();
WorldGeneration.setWorldGen(generator);
generator.init();
await StartGenerator({});
