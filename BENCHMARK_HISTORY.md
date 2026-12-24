# Space Pimp Commander — Hardware Benchmark History

This is the persistent project record for device-side graphics and voxel-performance tests. Results are copied from user-run browser reports; they are not synthetic estimates.

## Device profile
- Browser: Android Chrome 159 on Android 10 (reported by benchmark)
- Hardware concurrency: 4
- Device memory: 4 GB (browser-reported estimate, not GPU VRAM)
- Renderer: WebGPU
- Browsers do not expose a dependable per-page GPU-memory measurement.

## Surface-detail benchmark series
These Babylon.js runs use a voxel-style heightfield/surface mesh, not a full 3D volume. Fine-pitch passes keep a 768 × 768 grid (589,824 cells), shrinking the physical patch as pitch decreases.

| Pass | Pitch | Physical patch | Cells | Triangles | Meshes | Build ms | Avg FPS | Min FPS | Errors |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| max | 6.25 cm | 32 m × 32 m | 262,144 | 601,668 | 457 | 444.5 | 72.66 | 42.61 | 0 |
| extreme | 3.125 cm | 24 m × 24 m | 589,824 | 1,363,570 | 457 | 902.6 | 69.62 | 13.55 | 0 |
| detail | 1.5625 cm | 12 m × 12 m | 589,824 | 1,362,128 | 457 | 744.8 | 71.29 | 14.97 | 0 |
| ultra | 7.8125 mm | 6 m × 6 m | 589,824 | 1,363,570 | 457 | 808.6 | 83.67 | 32.6 | 0 |
| micro | 3.90625 mm | 3 m × 3 m | 589,824 | not retained | not retained | not retained | not retained | not retained | not retained |
| nano | 1.953125 mm | 1.5 m × 1.5 m | 589,824 | 1,364,006 | 457 | 687.8 | 93.58 | 34.99 | 0 |
| sub-mm | 0.9765625 mm | 0.75 m × 0.75 m | 589,824 | 1,364,026 | 457 | 725.4 | 86.88 | 10.41 | 0 |

*Micro triangle/mesh values are carried forward from project notes as provisional; its full run report was not retained.

### Interpretation
- Nano is the highest recorded average-FPS result: 93.58 FPS over 60.002 seconds. Its median was approximately 109.65 FPS.
- Sub-mm median was approximately 84.64 FPS.
- Results show strong rendering headroom on this Android device, but not whole-world sub-mm density.
- FPS samples cluster around 60 and 110–115, with intermittent dips. Average FPS alone hides frame-time spikes.
- No reliable GPU-memory measurement has been captured.

## Next benchmark: true 3D editable voxel volume
The separate voxel-volume.html test is designed to measure occupied/empty XYZ cells, a carved cave, an overhang arch, greedy meshing, spherical destructive edits and remeshing. It records build/edit/remesh time, occupancy, visible quads/triangles and sustained FPS. Start at 24³ or 32³ on mobile; 48³ and 64³ are deliberate stress tests.

## 3D volume test runs
### Android Chrome 159 / WebGPU — 64³ stress run
- Device report: Android 10 UA, 4 hardware threads, 4 GB browser-reported device memory.
- Chunk: 64 × 64 × 64 = 262,144 possible cells; voxel pitch 0.25 m; volume extent 16 m.
- Initial occupancy: 79,489 voxels (30.32%); after edit: 68,437 (26.11%).
- Destructive edit removed 11,052 voxels (13.90% of initially occupied cells).
- Greedy output: 2,267 quads / 4,534 triangles; 1 draw mesh.
- Initial build: 156.3 ms; destruction operation: 0 ms reported; remesh: 15 ms.
- 60-second FPS capture: 59 samples; average 75.35 FPS; median 72.98 FPS; minimum 57.60 FPS; maximum 105 FPS. 57/59 samples were at least 60 FPS.
- Errors: 0.

### Interpretation
- This is the first recorded true 3D editable-volume result, and the first 64³ stress run.
- The volume contains 262,144 possible cells, but only 2,267 greedy surface quads were sent to the renderer. This demonstrates why exposed-face merging is important: raw voxel count is not the same as rendered polygon count.
- A single draw mesh and 15 ms remesh after removing 11,052 occupied cells are promising for destructible terrain. The reported 0 ms destruction time likely reflects timer granularity or the edit operation being cheaper than the remesh; retain it as reported rather than treating it as a measured zero-cost operation.
- Sustained performance is near 60 FPS at the low end, with a 75.35 FPS mean. The two samples below 60 FPS are 57.78 and 57.60.
- This is one chunk and one device/browser configuration, not proof of unlimited world scale. Next priorities: multi-chunk seams, edits crossing chunk boundaries, asynchronous/worker meshing, streaming, and memory pressure at larger concurrent chunk counts.

### Android Chrome 159 / WebGPU — 64³ repeat run
- Same device/browser configuration and same reported workload as the first run: 64³ (262,144 possible cells), 0.25 m pitch, 16 m extent.
- Initial occupancy: 79,489; remaining: 68,437; removed: 11,052.
- Greedy output: 2,267 quads / 4,534 triangles; 1 draw mesh.
- Initial build: 174.4 ms; destruction: 0.1 ms; remesh: 25.1 ms.
- 60-second FPS capture: 59 samples; average 76.81 FPS; median 77.98 FPS; minimum 51.55 FPS; maximum 98.50 FPS. 57/59 samples were at least 60 FPS.
- Errors: 0.

### Repeat-run comparison
| Metric | Run 1 | Run 2 |
|---|---:|---:|
| Initial build | 156.3 ms | 174.4 ms |
| Destruction | 0 ms reported | 0.1 ms |
| Remesh | 15.0 ms | 25.1 ms |
| Average FPS | 75.35 | 76.81 |
| Median FPS | 72.98 | 77.98 |
| Minimum FPS | 57.60 | 51.55 |
| Maximum FPS | 105.00 | 98.50 |
| Errors | 0 | 0 |

The two runs agree closely on occupancy and mesh output, as expected for the same deterministic scene. Average FPS differs by about 1.46 FPS (1.9%); the repeat run has a higher median but a lower minimum. Build and remesh times vary more than FPS, so more repeats are needed before treating those timings as stable. Both runs show 57 of 59 samples at or above 60 FPS, with occasional frame-time dips. This is evidence of repeatable performance for one isolated chunk, not yet multi-chunk scalability.
