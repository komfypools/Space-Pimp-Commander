import { test, expect } from "@playwright/test";
import { SpatialSubstrate, canonicalJson, sha256 } from "../src/spatial-substrate";
test("uniform fixed-pitch lattice has six equal-distance interior links and six Freudenthal tetrahedra per cube",async()=>{
  const world=new SpatialSubstrate({dimensions:[2,2,2],spacing:2});
  expect(world.stats.nodes).toBe(27);expect(world.stats.tetrahedra).toBe(48);expect(world.stats.totalVolume).toBeCloseTo(64,10);
  const center=world.nodes.get("node:1,1,1")!;expect(center.neighborIds).toHaveLength(6);
  for(const id of center.neighborIds)expect(Math.hypot(...center.position.map((v,i)=>v-world.nodes.get(id)!.position[i]))).toBeCloseTo(2,10);
  expect(world.nodes.get("node:0,0,0")?.neighborIds).toHaveLength(3);
  expect(world.validate().valid).toBe(true);
});
test("tetrahedral decomposition has four vertices and deduplicated shared faces",async()=>{
  const world=new SpatialSubstrate({dimensions:[1,1,1]});expect(world.stats.nodes).toBe(8);expect(world.stats.tetrahedra).toBe(6);expect(world.stats.faces).toBe(18);
  for(const cell of world.tetrahedra.values()){expect(cell.vertices).toHaveLength(4);expect(cell.faces).toHaveLength(4);expect(cell.volume).toBeGreaterThan(0);}
  expect([...world.edges.values()].some(e=>e.kind==="tetrahedral-diagonal")).toBe(true);
  expect([...world.edges.values()].filter(e=>e.kind==="uniform-lattice-link").every(e=>e.length===1)).toBe(true);
});
test("field propagation changes temperature while fixed coordinates remain stable and total heat is conserved",async()=>{
  const world=new SpatialSubstrate({dimensions:[2,2,2]});const center=world.nodes.get("node:1,1,1")!,before=center.position;
  world.setTemperatureAt([0,0,0],1000);
  const totalBefore=[...world.nodes.values()].reduce((s,n)=>s+n.state.temperature,0);
  world.step(1,0.1);
  const totalAfter=[...world.nodes.values()].reduce((s,n)=>s+n.state.temperature,0);
  expect(world.nodes.get("node:0,0,0")!.state.temperature).toBeLessThan(1000);
  expect(world.nodes.get("node:1,0,0")!.state.temperature).toBeGreaterThan(293.15);
  expect(totalAfter).toBeCloseTo(totalBefore,9);
  expect(center.position).toEqual(before);expect(world.time).toBe(1);
});
test("canonical JSON and SHA-256 are deterministic",async()=>{
  expect(canonicalJson({b:2,a:1})).toBe(canonicalJson({a:1,b:2}));
  expect(await sha256({b:2,a:1})).toBe(await sha256({a:1,b:2}));
  expect(await sha256("spc")).toHaveLength(64);
});
test("manifest includes geometry and content hashes",async()=>{
  const manifest=await new SpatialSubstrate({dimensions:[1,1,1]}).toManifest();
  expect(manifest.schema).toBe("spc.spatial-substrate/0.1");expect(manifest.hashes.nodes).toHaveLength(64);expect(manifest.elements.tetrahedra).toHaveLength(6);
});
