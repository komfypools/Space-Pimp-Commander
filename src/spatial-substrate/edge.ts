import type { SpatialEdge, SpatialNode } from "./types";
import { distance } from "./coordinates";
export const edgeId = (a: string, b: string): string => [a,b].sort().join("|");
export function createEdge(a: SpatialNode, b: SpatialNode): SpatialEdge {
  const endpoints = [a.id,b.id].sort() as [string,string];
  return { id: `edge:${endpoints.join("|")}`, type: "edge", endpoints, length: distance(a.position,b.position) };
}
