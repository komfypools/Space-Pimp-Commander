import { Color3, Mesh, PBRMaterial, Scene, VertexData } from "@babylonjs/core";

/**
 * Chunked voxel-surface terrain for Pimpala.
 *
 * Each 0.5m square is an authored terrain voxel with a stable coordinate ID,
 * material classification and quantized elevation. Chunks are independent
 * Babylon meshes so later damage/terraforming can rebuild only touched chunks.
 * The far mountain silhouettes remain separate terrain features and can use
 * coarser LOD; this high-resolution field is the playable ground layer.
 */
export interface VoxelTerrainOptions {
  extent?: number;
  pitch?: number;
  chunkCells?: number;
  seed?: number;
}
export interface VoxelTerrainResult {
  chunks: Mesh[];
  cellCount: number;
  pitch: number;
  extent: number;
}

function hash(x: number, z: number, seed: number): number {
  const v = Math.sin(x * 127.1 + z * 311.7 + seed * 74.7) * 43758.5453123;
  return (v - Math.floor(v)) * 2 - 1;
}
function noise(x: number, z: number, seed: number): number {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz, seed), b = hash(ix + 1, iz, seed);
  const c = hash(ix, iz + 1, seed), d = hash(ix + 1, iz + 1, seed);
  return (a + (b - a) * sx) * (1 - sz) + (c + (d - c) * sx) * sz;
}
function terrainHeight(x: number, z: number, seed: number): number {
  const broad = noise(x * 0.035, z * 0.035, seed) * 0.42;
  const detail = noise(x * 0.19, z * 0.19, seed + 13) * 0.11;
  const grit = noise(x * 0.72, z * 0.72, seed + 31) * 0.035;
  return Math.round((broad + detail + grit) / 0.025) * 0.025;
}

export function createVoxelTerrain(scene: Scene, material: PBRMaterial, options: VoxelTerrainOptions = {}): VoxelTerrainResult {
  const extent = options.extent ?? 190;
  const pitch = options.pitch ?? 0.5;
  const chunkCells = options.chunkCells ?? 32;
  const seed = options.seed ?? 73129;
  const cells = Math.ceil(extent / pitch);
  const half = extent / 2;
  const chunks: Mesh[] = [];
  let cellCount = 0;

  for (let cz = 0; cz < cells; cz += chunkCells) {
    for (let cx = 0; cx < cells; cx += chunkCells) {
      const width = Math.min(chunkCells, cells - cx);
      const depth = Math.min(chunkCells, cells - cz);
      const positions: number[] = [];
      const indices: number[] = [];
      const colors: number[] = [];
      const normals: number[] = [];
      const materialIds: number[] = [];

      for (let zc = 0; zc < depth; zc++) {
        for (let xc = 0; xc < width; xc++) {
          const gx = cx + xc, gz = cz + zc;
          const x0 = gx * pitch - half, x1 = x0 + pitch;
          const z0 = gz * pitch - half, z1 = z0 + pitch;
          const h = terrainHeight((x0 + x1) * 0.5, (z0 + z1) * 0.5, seed);
          const n = positions.length / 3;
          positions.push(x0,h,z0, x1,h,z0, x1,h,z1, x0,h,z1);
          indices.push(n,n+2,n+1, n,n+3,n+2);
          const variation = noise(gx * 0.21, gz * 0.21, seed + 101) * 0.045;
          const dust = noise(gx * 0.055, gz * 0.055, seed + 203) * 0.035;
          const r = Math.max(0.25, Math.min(0.9, 0.68 + variation + dust));
          const g = Math.max(0.16, Math.min(0.65, 0.39 + variation * 0.65 + dust));
          const blue = Math.max(0.10, Math.min(0.45, 0.27 + variation * 0.4));
          for (let i = 0; i < 4; i++) {
            colors.push(r,g,blue,1);
            normals.push(0,1,0);
          }
          // 0 = packed red earth; 1 = gravelly rise. Coordinates are stable.
          materialIds.push(Math.abs(h) > 0.28 ? 1 : 0);
          cellCount++;
        }
      }

      const mesh = new Mesh(`pimpala-voxel-terrain-${cx}-${cz}`, scene);
      const data = new VertexData();
      data.positions = positions;
      data.indices = indices;
      data.colors = colors;
      data.normals = normals;
      data.applyToMesh(mesh, false);
      mesh.material = material;
      mesh.checkCollisions = true;
      mesh.isPickable = false;
      mesh.receiveShadows = true;
      mesh.metadata = {
        worldObjectId: `terrain.chunk.${cx}.${cz}`,
        objectType: "voxel-terrain-chunk",
        voxelPitch: pitch,
        cellCount: width * depth,
        gridOrigin: { x: cx, z: cz },
        materialIds,
        editable: true,
      };
      chunks.push(mesh);
    }
  }
  return { chunks, cellCount, pitch, extent };
}
