import type { SpatialNode } from "./types";
/** Explicit-Euler heat diffusion on the fixed 26-neighbor graph. This is a prototype scalar-field solver, not a full physical material model. */
export function diffuseTemperature(nodes: Map<string,SpatialNode>, dt:number, diffusivity=0.08): void {
  if(!(dt>0) || !Number.isFinite(dt)) throw new RangeError("dt must be finite and positive");
  if(diffusivity<0 || !Number.isFinite(diffusivity)) throw new RangeError("diffusivity must be finite and non-negative");
  const delta = new Map<string,number>();
  for(const node of nodes.values()) {
    if(!node.neighborIds.length){delta.set(node.id,0);continue;}
    const mean = node.neighborIds.reduce((sum,id)=>sum+(nodes.get(id)?.state.temperature ?? node.state.temperature),0)/node.neighborIds.length;
    delta.set(node.id,(mean-node.state.temperature)*Math.min(1,diffusivity*dt));
  }
  for(const node of nodes.values()) node.state.temperature += delta.get(node.id) ?? 0;
}
