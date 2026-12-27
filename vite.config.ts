import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  base: "/Space-Pimp-Commander/",
  worker: { format: "es" },
  optimizeDeps: {
    include: [
      "@divinevoxel/vlox/Init/StartRenderer",
      "@divinevoxel/vlox/Init/StartWorld",
      "@divinevoxel/vlox/Init/StartGenerator",
      "@divinevoxel/vlox/Init/StartMesher",
      "@divinevoxel/vlox/WorldSimulation",
      "@divinevoxel/vlox/Util/TickInterval",
      "@divinevoxel/vlox/Tasks/WorldGeneration/WorldGeneration",
      "@divinevoxel/vlox/World/WorldSpaces",
      "@divinevoxel/vlox-babylon/Init/Classic/InitDVEBRClassic",
      "@amodx/threads",
    ],
  },
  build: {
    target: "esnext",
    rollupOptions: {
      input: {
        game: resolve(process.cwd(), "index.html"),
        benchmark: resolve(process.cwd(), "benchmark.html"),
        voxelVolume: resolve(process.cwd(), "voxel-volume.html"),
        technologyLab: resolve(process.cwd(), "technology-lab.html"),
        vloxLab: resolve(process.cwd(), "vlox-lab.html"),
        vloxMinimal: resolve(process.cwd(), "vlox-minimal.html"),
        voxelIsland: resolve(process.cwd(), "voxel-island.html"),
        proceduralArtShowcase: resolve(process.cwd(), "procedural-art-showcase.html"),
        graphicsFrontier: resolve(process.cwd(), "graphics-frontier.html"),
        combinedFrontier: resolve(process.cwd(), "combined-frontier.html"),
        frontierArtBenchmark: resolve(process.cwd(), "frontier-art-benchmark.html"),
      },
    },
  },
});
