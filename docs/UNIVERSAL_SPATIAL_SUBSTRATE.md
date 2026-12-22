# Universal Spatial Substrate v0.1

## Research decisions

The prototype uses a regular, fixed-coordinate cubic lattice as its substrate and a Freudenthal/Kuhn subdivision of each lattice cube into six tetrahedra. This is a practical, deterministic simplicial decomposition: every tetrahedron is a 3-simplex with four vertices, four triangular faces, six edges and positive volume. The abstract simplicial-complex model supplies explicit incidence relationships across dimensions.

References:
- CGAL 3D Simplicial Mesh Data Structures: https://doc.cgal.org/latest/SMDS_3/index.html
- Discrete Differential Geometry: An Applied Introduction (SIGGRAPH 2006): https://geometry.caltech.edu/pubs/GSD06.pdf
- Freudenthal partition into six tetrahedra per cube: https://math.vanderbilt.edu/schumake/c1ams.pdf
- Uniform tetrahedral refinement: https://lyc102.github.io/ifem/mesh/uniformrefine3/

## Why this first prototype

- The integer lattice coordinate is the stable node identity basis; world coordinates are derived from origin and spacing.
- Each node stores a 26-neighborhood for local field propagation.
- Tetrahedral cells provide a conforming volumetric decomposition of each cube.
- Edges and faces are deduplicated by canonical endpoint/vertex IDs; shared faces record incident cells.
- JSON is the inspectable manifest, not the hot-path geometry store. Production-scale geometry should move to typed binary buffers with a JSON manifest.
- SHA-256 hashes are calculated over canonical JSON content, excluding the hash field itself.
- The initial dynamics demonstration is explicit scalar heat diffusion. It is deliberately a toy field solver, not a claim of physically complete fluid, solid, EM or relativistic simulation.

## Known limitations

A cubic lattice and its chosen tetrahedral diagonalization are not rotationally isotropic. The 26-neighbor stencil is a prototype neighborhood, not a physically calibrated interaction law. Large worlds require chunking, typed arrays, sparse active regions, adaptive refinement and carefully selected stable time steps. SHA-256 is for integrity/content identity; stable element IDs remain separate from content hashes.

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
2. A 1×1×1 cube creates 8 nodes and 6 tetrahedra.
3. A 2×2×2 cube lattice creates 27 nodes and 48 tetrahedra.
4. Tetrahedron volumes are positive and sum to the enclosing lattice volume.
5. Shared faces are deduplicated and track incident tetrahedra.
6. State propagation changes field values without moving fixed substrate coordinates.
7. Canonical JSON hashing is deterministic.
8. Validation reports missing references, duplicate neighbors, invalid IDs and degenerate cells.
