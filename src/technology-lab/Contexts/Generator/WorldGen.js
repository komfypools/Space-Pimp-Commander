import { WorldGeneration } from "@divinevoxel/vlox/Tasks/WorldGeneration/WorldGeneration";
import { WorldSpaces } from "@divinevoxel/vlox/World/WorldSpaces";

export class WorldGen {
  static instance;
  brush;

  constructor() {
    if (WorldGen.instance) return WorldGen.instance;
    WorldGen.instance = this;
  }

  init() {
    this.brush = WorldGeneration.getBrush();
  }

  async generate(dimension, cx, y, cz) {
    const brush = this.brush;
    brush.start(dimension, cx, y, cz);
    const chunkWidth = WorldSpaces.section.bounds.x;
    const chunkDepth = WorldSpaces.section.bounds.z;
    const startY = 60;
    brush.setId("dve_box");
    for (let x = cx; x < chunkWidth + cx; x++) {
      for (let z = cz; z < chunkDepth + cz; z++) {
        brush.setXYZ(x, startY + y, z).paint();
      }
    }
    brush.stop();
  }

  async decorate() {}
}
