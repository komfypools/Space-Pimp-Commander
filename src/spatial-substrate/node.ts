import type { NodeState, SpatialNode, Vec3 } from "./types";
import { gridToWorld, nodeId } from "./coordinates";
export const DEFAULT_NODE_STATE: NodeState = { material: "vacuum", temperature: 293.15, energy: 0, velocity: [0,0,0], active: false };
export function createNode(grid: Vec3, spacing: number, origin: Vec3): SpatialNode {
  return { id: nodeId(grid), type: "node", grid, position: gridToWorld(grid, spacing, origin), neighborIds: [], state: { ...DEFAULT_NODE_STATE } };
}
