import { test, expect } from "@playwright/test";
import { SpatialSubstrate, canonicalJson, sha256 } from "../src/spatial-substrate";

test("uniform lattice has stable coordinates, 26-neighbor topology and Freudenthal tetrahedra", async () => {
  const world = new SpatialSubstrate({ dimensions:[2,2,2], spacing:2 });
  expect(world.stats.nodes).toBe(27);
  expect(world.stats.tetrahedra).toBe(48);
  expect(world.stats.totalVolume).toBeCloseTo(64,10);
  expect(world.nodes.get("node:1,1,1")?.neighborIds).toHaveLength(26);
  expect(world.nodes.get("node:0,0,0")?.neighborIds).toHaveLength(7);
  expect(world.validate().valid).toBe(true);
});
test("tetrahedral elements have four vertices and shared faces are deduplicated", async () => {
  const world = new SpatialSubstrate({ dimensions:[1,1,1] });
  expect(world.stats.nodes).toBe(8);
  expect(world.stats.tetrahedra).toBe(6);
  expect(world.stats.faces).toBe(18);
  for(const cell of world.tetrahedra.values()) {
    expect(cell.vertices).toHaveLength(4);
    expect(cell.faces).toHaveLength(4);
    expect(cell.volume).toBeGreaterThan(0);
  }
});
test("temperature changes propagate while fixed node identities and coordinates remain stable", async () => {
  const world = new SpatialSubstrate({ dimensions:[2,2,2] });
  const center=world.nodes.get("node:1,1,1")!;
  const before=center.position;
  world.setTemperatureAt([0,0,0],1000);
  world.step(1,0.1);
  expect(world.nodes.get("node:0,0,0")!.state.temperature).toBeLessThan(1000);
  expect(world.nodes.get("node:1,1,1")!.state.temperature).toBeGreaterThan(293.15);
  expect(world.nodes.get("node:1,1,1")!.position).toEqual(before);
  expect(world.time).toBe(1);
});
test("canonical JSON and SHA-256 are deterministic", async () => {
  expect(canonicalJson({b:2,a:1})).toBe(canonicalJson({a:1,b:2}));
  expect(await sha256({b:2,a:1})).toBe(await sha256({a:1,b:2}));
  expect(await sha256("spc")).toHaveLength(64);
});
test("manifest includes geometry and content hashes", async () => {
  const world = new SpatialSubstrate({ dimensions:[1,1,1] });
  const manifest=await world.toManifest();
  expect(manifest.schema).toBe("spc.spatial-substrate/0.1");
  expect(manifest.hashes.nodes).toHaveLength(64);
  expect(manifest.elements.tetrahedra).toHaveLength(6);
});
