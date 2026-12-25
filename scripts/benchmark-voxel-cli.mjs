import { mkdir, readFile, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { performance } from "node:perf_hooks";

const root = process.cwd();
const outputDir = join(root, "artifacts");
const assetRoot = join(root, "public", "assets", "copperbluff");
await mkdir(outputDir, { recursive: true });
const cli = join(root, "node_modules", "@voxel-tool", "cli", "bin", "voxel-export.mjs");
const manifest = JSON.parse(await readFile(join(assetRoot, "asset-manifest.json"), "utf8"));
if (!Array.isArray(manifest.assets) || manifest.assets.length !== 46) {
  throw new Error("Expected 46 repository GLBs, found " + (manifest.assets?.length ?? "no asset list"));
}
const detailed = new Set(["town_barrel.glb", "town_wall_door.glb", "town_saloon.glb"]);
const results = [];

for (const asset of manifest.assets) {
  const name = asset.glb.split("/").pop();
  const input = join(assetRoot, "models", name);
  const output = join(outputDir, name.replace(/\.glb$/i, ".vox"));
  const resolution = detailed.has(name) ? 48 : 24;
  await readFile(input); // Fail early with the exact missing source path.
  const started = performance.now();
  const run = spawnSync(process.execPath, [cli, input, "--resolution", String(resolution), "--output", output], { encoding: "utf8", timeout: 120000 });
  const elapsed = performance.now() - started;
  if (run.error) throw run.error;
  if (run.status !== 0) throw new Error(`voxel-tool failed for ${name}:\n${run.stdout}\n${run.stderr}`);
  const bytes = await readFile(output);
  if (bytes.length < 20 || bytes.toString("ascii", 0, 4) !== "VOX ") {
    throw new Error(`Invalid MagicaVoxel output for ${name}: missing VOX header`);
  }
  results.push({
    asset: name,
    resolution_max_axis: resolution,
    output_format: "MagicaVoxel VOX",
    output_bytes: bytes.length,
    elapsed_ms: Number(elapsed.toFixed(2)),
    header: bytes.toString("ascii", 0, 4),
    version: bytes.readUInt32LE(4)
  });
  console.log(`PASS ${name}: ${bytes.length} bytes at ${resolution}³ max axis in ${elapsed.toFixed(1)} ms`);
}
const report = {
  benchmark: "voxel-tool-cli-glb-to-vox",
  package: "@voxel-tool/cli",
  package_version: "0.1.2",
  source_library: manifest.title,
  source_asset_count: manifest.assets.length,
  converted_asset_count: results.length,
  node: process.version,
  results
};
await writeFile(join(outputDir, "voxel-tool-cli-report.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ ...report, results: results.map(({ asset, resolution_max_axis, output_bytes, elapsed_ms }) => ({ asset, resolution_max_axis, output_bytes, elapsed_ms })) }, null, 2));
