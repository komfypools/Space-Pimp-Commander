import type { SpatialEdge, SpatialNode } from "./types";
import { distance } from "./coordinates";
export const edgeId = (a: string, b: string): string => [a,b].sort().join("|");
export function createEdge(a: SpatialNode, b: SpatialNode): SpatialEdge {
  const endpoints = [a.id,b.id].sort() as [string,string];
  const delta=[Math.abs(a.grid[0]-b.grid[0]),Math.abs(a.grid[1]-b.grid[1]),Math.abs(a.grid[2]-b.grid[2])];
  const kind=delta.reduce((sum,v)=>sum+v,0)===1 ? "uniform-lattice-link" : "tetrahedral-diagonal";
  return { id:`edge:${endpoints.join("|")}`, type:"edge", kind, endpoints, length:distance(a.position,b.position) };
}
