import assert from "node:assert/strict";
import { writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { voxelizeMesh } from "@margoengine/voxel-edit/voxelize";

const positions = new Float32Array([
  0, 0, 0,  1, 0, 0,  0, 1, 0,  0, 0, 1
]);
const indices = new Uint32Array([
  0, 2, 1,  0, 1, 3,  0, 3, 2,  1, 2, 3
]);
const color = new Uint8Array([
  220, 80, 50, 255,  220, 80, 50, 255,
  220, 80, 50, 255,  220, 80, 50, 255
]);
const count = grid => grid.voxels.reduce((n, v) => n + (v !== 0 ? 1 : 0), 0);
const run = async fill => {
  const started = performance.now();
  const result = await voxelizeMesh(positions, indices, {
    size: 24, fill, colors: { vertex: color }, paletteSize: 32, maxCells: 1_000_000
  });
  const elapsed = performance.now() - started;
  assert.equal(result.grid.size.length, 3, "voxel grid must be 3D");
  assert.ok(result.grid.voxels instanceof Uint8Array, "voxel occupancy must be Uint8Array");
  assert.ok(count(result.grid) > 0, fill + " conversion must produce occupied cells");
  assert.ok(result.palette && result.palette.length > 0, "palette must be present");
  return {
    fill,
    size: result.grid.size,
    occupied_voxels: count(result.grid),
    palette_bytes: result.palette.length,
    voxel_size: result.voxelSize,
    origin: result.origin,
    open_rows: result.openRows,
    elapsed_ms: Number(elapsed.toFixed(2))
  };
};
const surface = await run("surface");
const solid = await run("solid");
const report = {
  benchmark: "margo-voxel-edit-mesh-to-grid",
  package: "@margoengine/voxel-edit",
  package_version: "1.0.1",
  license: "Apache-2.0",
  test_mesh: "closed tetrahedron with vertex RGBA",
  results: [surface, solid]
};
const out = join(process.cwd(), "artifacts");
await mkdir(out, { recursive: true });
await writeFile(join(out, "margo-voxelize-report.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
