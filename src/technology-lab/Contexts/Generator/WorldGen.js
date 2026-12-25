import { WorldGeneration } from "@divinevoxel/vlox/Tasks/WorldGeneration/WorldGeneration";
import { WorldSpaces } from "@divinevoxel/vlox/World/WorldSpaces";

let loggedFirstSection = false;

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
    if (!this.brush) throw new Error("Vlox WorldGen brush was not initialized");
    if (!loggedFirstSection) {
      console.log("SPC Vlox first generated section", dimension, cx, y, cz);
      loggedFirstSection = true;
    }
    const brush = this.brush;
    brush.start(dimension, cx, y, cz);
    const width = WorldSpaces.section.bounds.x;
    const depth = WorldSpaces.section.bounds.z;
    const floorY = 1;
    brush.setId("spc_test_block");
    let painted = 0;
    for (let x = cx; x < cx + width; x++) {
      for (let z = cz; z < cz + depth; z++) {
        // Match the official Vlox getting-started example: do not silently
        // swallow a failed setXYZ/paint operation with optional chaining.
        brush.setXYZ(x, floorY + y, z).paint();
        painted++;
      }
    }
    brush.stop();
    if (painted !== width * depth) {
      throw new Error(`Vlox generated section painted ${painted}/${width * depth} cells`);
    }
    if (!this.loggedPaintProbe) {
      console.log("SPC Vlox generated section paint", JSON.stringify({
        dimension, section: [cx, y, cz], width, depth, painted
      }));
      this.loggedPaintProbe = true;
    }
  }
  async decorate() {}
}
