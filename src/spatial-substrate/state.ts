import type { NodeState, SpatialNode } from "./types";
export interface StateSnapshot { time:number; states: Record<string,NodeState>; }
export function snapshotState(time:number,nodes:Iterable<SpatialNode>):StateSnapshot {
  const states:Record<string,NodeState>={};
  for(const node of nodes) states[node.id]={...node.state,velocity:[...node.state.velocity] as [number,number,number]};
  return {time,states};
}
