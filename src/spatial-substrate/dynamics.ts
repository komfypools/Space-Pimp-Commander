import type { SpatialNode } from "./types";
/** Conservative pairwise heat exchange on the six equal-length substrate links. */
export function diffuseTemperature(nodes:Map<string,SpatialNode>,dt:number,diffusivity=0.08,spacing=1):void {
  if(!(dt>0)||!Number.isFinite(dt))throw new RangeError("dt must be finite and positive");
  if(diffusivity<0||!Number.isFinite(diffusivity))throw new RangeError("diffusivity must be finite and non-negative");
  if(!(spacing>0)||!Number.isFinite(spacing))throw new RangeError("spacing must be finite and positive");
  const delta=new Map<string,number>();
  for(const node of nodes.values())delta.set(node.id,0);
  const alpha=Math.min(1/6,diffusivity*dt/(6*spacing*spacing));
  for(const node of nodes.values()) for(const neighborId of node.neighborIds) {
    if(node.id>=neighborId)continue;
    const neighbor=nodes.get(neighborId);
    if(!neighbor)continue;
    const flux=(neighbor.state.temperature-node.state.temperature)*alpha;
    delta.set(node.id,(delta.get(node.id)??0)+flux);
    delta.set(neighborId,(delta.get(neighborId)??0)-flux);
  }
  for(const node of nodes.values())node.state.temperature+=delta.get(node.id)??0;
}
