# Universal Spatial Substrate v0.1
## Research decisions
The prototype uses a regular fixed-pitch cubic lattice. Each interior node has exactly six primary links to its face-adjacent neighbors; all six have identical length (the configured spacing). Each lattice cube is independently decomposed by the Freudenthal/Kuhn method into six tetrahedra. The resulting simplicial complex includes additional face/body diagonals, explicitly tagged as derived tetrahedral edges rather than equal-pitch substrate links.

References:
- CGAL 3D Simplicial Mesh Data Structures: https://doc.cgal.org/latest/SMDS_3/index.html
- Discrete Differential Geometry: An Applied Introduction (SIGGRAPH 2006): https://geometry.caltech.edu/pubs/GSD06.pdf
- Freudenthal partition into six tetrahedra per cube: https://math.vanderbilt.edu/schumake/c1ams.pdf
- Uniform tetrahedral refinement: https://lyc102.github.io/ifem/mesh/uniformrefine3/

## Design
- Integer grid coordinates give stable node IDs; world positions derive from origin and fixed spacing.
- Six equal-length axis-aligned links form the primary substrate graph.
- Tetrahedral diagonals exist as geometric cell edges and have their own lengths and type.
- Each tetrahedron has four vertices, four triangular faces, six edges and positive volume.
- Shared faces are deduplicated and list incident cells.
- The JSON manifest is for inspection and exchange, not the hot-path geometry store; production-scale data should use typed binary buffers plus a JSON manifest.
- SHA-256 is computed over canonical JSON content, excluding the hash field; stable IDs are separate from content hashes.
- The prototype dynamic field is conservative pairwise heat exchange on primary lattice links. It is a test of state propagation, not a complete physical material model.

## Known limitations
The cubic lattice and six-link stencil are directionally biased; this is not a rotationally isotropic physical theory. The Freudenthal tetrahedral diagonals add directions for geometry but are not used as primary equal-distance substrate links. Large worlds need chunking, typed arrays, sparse active regions, adaptive refinement and calibrated solvers. The renderer is an optional wireframe diagnostic, not the final world renderer.

## API
```ts
const world = new SpatialSubstrate({ dimensions: [8, 4, 8], spacing: 0.5 });
world.setTemperatureAt([2, 2, 2], 900);
world.step(1 / 60);
const report = world.validate();
const manifest = await world.toManifest();
```

## Acceptance checks
1. Integer grid coordinates yield deterministic node IDs.
2. Each interior node has six equal-distance primary links.
3. A 1×1×1 cube creates 8 nodes and 6 tetrahedra.
4. A 2×2×2 cube lattice creates 27 nodes and 48 tetrahedra.
5. Tetrahedron volumes are positive and sum to the enclosing lattice volume.
6. Shared faces are deduplicated and track incident tetrahedra.
7. Conservative field exchange changes temperature without moving substrate coordinates or changing total temperature sum.
8. Canonical JSON hashing is deterministic.
9. Validation reports missing references, duplicate neighbors, invalid IDs and degenerate cells.
