import { WorldGeneration } from "@divinevoxel/vlox/Tasks/WorldGeneration/WorldGeneration";
import { WorldSpaces } from "@divinevoxel/vlox/World/WorldSpaces";

// Worker.name is supplied by the parent; the worker entry URL remains static
// so Vite can emit and rewrite it as a production worker chunk.
const workerProfile = self.name || "official";

function terrainHeight(x, z) {
  // Deterministic, continuous multi-scale hills. No random state: a given
  // world coordinate always produces the same elevation.
  const broad = Math.sin(x * 0.021) * 5.5 + Math.cos(z * 0.024) * 4.5;
  const rolling = Math.sin((x + z) * 0.047) * 2.5 + Math.cos((x - z) * 0.039) * 2;
  const detail = Math.sin(x * 0.11 + z * 0.07) * 1.25;
  return Math.round(broad + rolling + detail);
}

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
    const brush = this.brush;
    brush.start(dimension, cx, y, cz);
    const chunkWidth = WorldSpaces.section.bounds.x;
    const chunkDepth = WorldSpaces.section.bounds.z;
    const baseY = 60 + y;

    if (workerProfile === "terrain-heightmap") {
      for (let x = cx; x < cx + chunkWidth; x++) {
        for (let z = cz; z < cz + chunkDepth; z++) {
          const surfaceY = baseY + terrainHeight(x, z);
          // A three-voxel crust gives the height field visible side faces
          // while keeping this first terrain test deliberately inexpensive.
          for (let layer = 0; layer < 3; layer++) {
            brush.setId("dve_box");
            brush.setXYZ(x, surfaceY - layer, z).paint();
          }
        }
      }
    } else {
      // Retained flat control profile matching the upstream minimal example.
      brush.setId("dve_box");
      for (let x = cx; x < cx + chunkWidth; x++) {
        for (let z = cz; z < cz + chunkDepth; z++) {
          brush.setXYZ(x, baseY, z).paint();
        }
      }
    }
    brush.stop();
  }

  async decorate() {}
}
