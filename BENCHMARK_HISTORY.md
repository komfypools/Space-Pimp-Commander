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
_No user-run 3D volume result recorded yet._
