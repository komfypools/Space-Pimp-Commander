import { WorldGeneration } from "@divinevoxel/vlox/Tasks/WorldGeneration/WorldGeneration";
import { WorldSpaces } from "@divinevoxel/vlox/World/WorldSpaces";

// Deterministic value noise: no runtime dependency, stable across workers and reloads.
const hash2 = (x, z, seed = 0) => {
  let n = Math.imul(x ^ seed, 0x45d9f3b) ^ Math.imul(z + seed, 0x27d4eb2d);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
};
const smooth = (t) => t * t * (3 - 2 * t);
function valueNoise(x, z, scale, seed) {
  const gx = Math.floor(x / scale), gz = Math.floor(z / scale);
  const tx = smooth((x / scale) - gx), tz = smooth((z / scale) - gz);
  const a = hash2(gx, gz, seed), b = hash2(gx + 1, gz, seed);
  const c = hash2(gx, gz + 1, seed), d = hash2(gx + 1, gz + 1, seed);
  const top = a + (b - a) * tx, bottom = c + (d - c) * tx;
  return top + (bottom - top) * tz;
}
function fbm(x, z, seed = 0) {
  return valueNoise(x, z, 72, seed) * 0.52 +
    valueNoise(x, z, 31, seed + 11) * 0.29 +
    valueNoise(x, z, 13, seed + 29) * 0.14 +
    valueNoise(x, z, 5, seed + 47) * 0.05;
}
function terrainAt(x, z) {
  const radius = Math.sqrt((x * 0.92) ** 2 + (z * 1.04) ** 2);
  const edge = Math.max(0, Math.min(1, (112 - radius) / 22));
  const islandMask = smooth(edge);
  const broad = fbm(x + 240, z - 90, 1703);
  const ridge = 1 - Math.abs(valueNoise(x, z, 25, 73) * 2 - 1);
  const height = 47 + islandMask * (9 + broad * 22 + ridge * 9);
  return { height: Math.floor(height), radius, islandMask, broad };
}
const pick = (x, z, salt = 0) => hash2(x, z, 9001 + salt);
const paint = (brush, id, x, y, z) => {
  self.__spcPaintCalls = (self.__spcPaintCalls || 0) + 1;
  brush.setId("spc_" + id);
  brush.setXYZ(x, y, z).paint();
};

export class WorldGen {
  static instance;
  brush;

  constructor() {
    if (WorldGen.instance) return WorldGen.instance;
    WorldGen.instance = this;
  }

  init() {
    self.__spcSectorBounds = { sector: WorldSpaces.sector.bounds, section: WorldSpaces.section.bounds };
    this.brush = WorldGeneration.getBrush();
  }

  async generate(dimension, cx, y, cz) {
    const brush = this.brush;
    const generateStartedAt = performance.now();
    self.__spcGenerateCalls = (self.__spcGenerateCalls || 0) + 1;
    brush.start(dimension, cx, y, cz);
    if (self.name !== "procedural-island") {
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
      return;
    }
    const width = WorldSpaces.sector.bounds.x;
    const depth = WorldSpaces.sector.bounds.z;
    // WorldGen.generate runs once per Vlox sector, not once per 16³ mesh
    // section. Use the full sector height so the island's entire elevation
    // range is written into the owning sector.
    const chunkBottom = y;
    const chunkTop = y + WorldSpaces.sector.bounds.y;
    const paintHere = (id, x, wy, z) => {
      if (wy >= chunkBottom && wy < chunkTop) paint(brush, id, x, wy, z);
    };

    // 112m island footprint at 0.5m per voxel. The outer radius fades into
    // open water/sky; terrain is generated only where the island exists.
    for (let x = cx; x < width + cx; x++) {
      for (let z = cz; z < depth + cz; z++) {
        const terrain = terrainAt(x, z);
        if (terrain.islandMask <= 0.015) continue;
        const surfaceY = Math.floor(terrain.height);
        // Keep the first qualification terrain shell to 12 voxel layers;
        // deepen it only after the streaming/meshing budget is established.
        const bottom = Math.max(chunkBottom, 44, surfaceY - 12);
        const top = Math.min(surfaceY, chunkTop - 1);
        if (top < bottom) continue;
        for (let wy = bottom; wy <= top; wy++) {
          const depthBelowSurface = surfaceY - wy;
          let material = "stone";
          if (depthBelowSurface === 0) {
            material = surfaceY <= 61 ? "sand" : surfaceY >= 77 ? "stone" : "grass";
          } else if (depthBelowSurface <= 3) {
            material = surfaceY <= 63 ? "sand" : "dirt";
          }
          // Exposed rocky ribs and highland outcrops break up the grassy slopes.
          if (surfaceY > 69 && terrain.broad < 0.30 && depthBelowSurface < 2) material = "stone";
          paint(brush, material, x, wy, z);
        }
      }
    }

    // Vegetation and geology are placed only by the vertical section that
    // contains the surface, with a margin so generated crowns stay in-chunk.
    const surfaceSection = chunkBottom <= 92 && chunkTop > 44;
    if (surfaceSection) {
      for (let x = cx + 3; x < cx + width - 3; x += 3) {
        for (let z = cz + 3; z < cz + depth - 3; z += 3) {
          const t = terrainAt(x, z);
          if (t.islandMask < 0.42 || t.height < 62 || t.height > 77) continue;
          const roll = pick(x, z);
          const surface = t.height;
          if (roll > 0.965) {
            // Chunky alien tree: irregular trunk, stepped crown and side lobes.
            const trunkHeight = 5 + Math.floor(pick(x, z, 1) * 4);
            for (let dy = 1; dy <= trunkHeight; dy++) paintHere("wood", x, surface + dy, z);
            const crownY = surface + trunkHeight;
            const radius = 2 + Math.floor(pick(x, z, 2) * 2);
            for (let dx = -radius; dx <= radius; dx++) {
              for (let dz = -radius; dz <= radius; dz++) {
                for (let dy = -1; dy <= 2; dy++) {
                  const shape = dx * dx + dz * dz + dy * dy * 1.8;
                  if (shape <= radius * radius + 1 && pick(x + dx, z + dz, dy + 4) > 0.13) {
                    paintHere("leaf", x + dx, crownY + dy, z + dz);
                  }
                }
              }
            }
          } else if (roll > 0.925) {
            // Low, asymmetric shrub.
            for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
              if (pick(x + dx, z + dz, 5) > 0.18) paintHere("leaf", x + dx, surface + 1, z + dz);
            }
          } else if (roll > 0.895) {
            // Fungal cluster with bright caps.
            const stalk = 2 + Math.floor(pick(x, z, 6) * 2);
            for (let dy = 1; dy <= stalk; dy++) paintHere("wood", x, surface + dy, z);
            paintHere("mushroom", x, surface + stalk + 1, z);
            if (pick(x, z, 7) > 0.5) paintHere("mushroom", x + 1, surface + stalk, z);
          } else if (roll > 0.875) {
            // Mineral spires.
            const crystalHeight = 2 + Math.floor(pick(x, z, 8) * 4);
            for (let dy = 1; dy <= crystalHeight; dy++) paintHere("crystal", x, surface + dy, z);
          }
        }
      }
    }

    // Boulder clusters are seeded independently of the vegetation pass.
    for (let x = cx + 2; x < cx + width - 2; x += 5) {
      for (let z = cz + 2; z < cz + depth - 2; z += 5) {
        const t = terrainAt(x, z);
        if (t.islandMask < 0.35 || pick(x, z, 19) < 0.93 || t.height < 60) continue;
        const r = 1 + Math.floor(pick(x, z, 20) * 2);
        for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
          if (dx * dx + dz * dz <= r * r + 1 && pick(x + dx, z + dz, 21) > 0.12) {
            paintHere("stone", x + dx, t.height + (Math.abs(dx) + Math.abs(dz) < r ? 1 : 0), z + dz);
          }
        }
      }
    }
    brush.stop();
    self.__spcGenerateCompleted = (self.__spcGenerateCompleted || 0) + 1;
    self.__spcLastGenerateMs = Math.round(performance.now() - generateStartedAt);
  }

  async decorate() {}
}
