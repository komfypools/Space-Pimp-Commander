import { WorldGeneration } from "@divinevoxel/vlox/Tasks/WorldGeneration/WorldGeneration";
import { WorldSpaces } from "@divinevoxel/vlox/World/WorldSpaces";

let loggedFirstSection = false;
let firstPaintProbeDone = false;

export class WorldGen {
  static instance;
  constructor() {
    if (WorldGen.instance) return WorldGen.instance;
    WorldGen.instance = this;
  }
  init() {
    this.brush = WorldGeneration.getBrush();
  }
  async generate(dimension, cx, y, cz) {
    if (!loggedFirstSection) { console.log("SPC Vlox first generated section", dimension, cx, y, cz); loggedFirstSection = true; }
    const brush = this.brush;
    brush.start(dimension, cx, y, cz);
    const width = WorldSpaces.section.bounds.x;
    const depth = WorldSpaces.section.bounds.z;
    const floorY = 1;
    brush.setId("spc_test_block");
    for (let x = cx; x < cx + width; x++) {
      for (let z = cz; z < cz + depth; z++) {
        brush.setXYZ(x, floorY + y, z)?.paint();
      }
    }
    brush.stop();
  }
  async decorate() {}
}