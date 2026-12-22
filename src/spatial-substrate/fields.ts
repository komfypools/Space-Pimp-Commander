import type { SpatialNode } from "./types";
export type ScalarField = Map<string,number>;
export function createScalarField(nodes: Iterable<SpatialNode>, initial = 0): ScalarField {
  return new Map([...nodes].map(node=>[node.id,initial]));
}
export function setMaterial(nodes: Iterable<SpatialNode>, material: string, predicate: (node:SpatialNode)=>boolean): number {
  let changed=0; for(const node of nodes) if(predicate(node)){node.state.material=material;node.state.active=true;changed++;} return changed;
}
