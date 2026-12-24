import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const assets = [
  { file: "marlow-bartender.glb", url: "https://grab3d.com/dl/mechanic-rigged/mechanic-rigged.glb", source: "Grab3D Mechanic — 600,488-triangle high-detail CC0 rigged character with walk/run animations" },
  { file: "frontier-shepherd.glb", url: "https://gobkit.com/freebies/human017/Shepherd.glb", source: "Gobkit Free Character Pack Vol.17 — Shepherd" },
  { file: "frontier-goat.glb", url: "https://gobkit.com/freebies/animalB/Goat.glb", source: "Gobkit Free Animal Pack — Goat" },
  { file: "archon-minion-a01.glb", url: "https://gobkit.com/freebies/minion/minion-a01.glb", source: "Gobkit Free Minions — Minion A-1" },
];

const destination = join(process.cwd(), "public", "assets", "npc");
await mkdir(destination, { recursive: true });

for (const asset of assets) {
  const path = join(destination, asset.file);
  try {
    const existing = await readFile(path);
    if (existing.subarray(0, 4).toString("ascii") === "glTF" && existing.length > 1024) {
      console.log(`NPC asset already present: ${asset.file} (${existing.length} bytes)`);
      continue;
    }
  } catch {
    // Missing file: fetch it below.
  }

  console.log(`Downloading ${asset.source}...`);
  try {
    const response = await fetch(asset.url, { headers: { "user-agent": "Space-Pimp-Commander-asset-pipeline/1.0" }, signal: AbortSignal.timeout(45000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length <= 1024 || bytes.subarray(0, 4).toString("ascii") !== "glTF") {
      throw new Error("Downloaded file is not a valid binary glTF");
    }
    await writeFile(path, bytes);
    console.log(`Imported ${asset.file}: ${bytes.length} bytes`);
  } catch (error) {
    console.warn(`Optional NPC asset unavailable: ${asset.file}: ${error.message}`);
    console.warn("Continuing build; the game must use its runtime fallback for this missing asset.");
  }
}

const license = `NPC asset licenses and provenance\n\nMarlow Finch replacement:\n- Grab3D Mechanic, high-detail rigged GLB (600,488 triangles, 4K PBR textures, walk/run clips).\n- Source: https://grab3d.com/models/characters/mechanic/\n- Direct GLB: https://grab3d.com/dl/mechanic-rigged/mechanic-rigged.glb\n- License: CC0 1.0 Universal; commercial use and modification permitted, no attribution required.\n\nOther included NPC assets: Gobkit Free Assets — CC0 1.0 Universal

Downloaded into this game by scripts/fetch-npc-assets.mjs:
- marlow-bartender.glb — Grab3D Mechanic, 600k-triangle high-detail rigged character
- frontier-shepherd.glb — Gobkit Free Character Pack Vol.17, Shepherd
- frontier-goat.glb — Gobkit Free Animal Pack, Goat
- archon-minion-a01.glb — Gobkit Free Minions, Minion A-1

Source: https://gobkit.com/freebies
Manifest: https://gobkit.com/api/free
License: CC0 1.0 (public domain dedication). Free for personal and commercial use; no attribution required.
Original source URLs and pack identities are retained above for provenance.
`;
await writeFile(join(destination, "ASSET-LICENSE.txt"), license);
