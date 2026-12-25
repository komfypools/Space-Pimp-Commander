import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  base: "/Space-Pimp-Commander/",
  // Module workers must preserve ESM semantics for dependencies that use top-level await.
  worker: { format: "es" },
  // Technology Lab renderer candidates are isolated multi-page entries.
  build: {
    rollupOptions: {
      input: {
        game: resolve(process.cwd(), "index.html"),
        benchmark: resolve(process.cwd(), "benchmark.html"),
        voxelVolume: resolve(process.cwd(), "voxel-volume.html"),
        technologyLab: resolve(process.cwd(), "technology-lab.html"),
        vloxLab: resolve(process.cwd(), "vlox-lab.html"),
        playcanvasLab: resolve(process.cwd(), "playcanvas-lab.html"),
        graphicsFrontier: resolve(process.cwd(), "graphics-frontier.html"),
        combinedFrontier: resolve(process.cwd(), "combined-frontier.html"),
      },
    },
  },
});
