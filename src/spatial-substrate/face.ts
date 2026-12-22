import type { SpatialFace } from "./types";
export const faceId = (vertices: readonly string[]): string => `face:${[...vertices].sort().join("|")}`;
export function createFace(vertices: readonly [string,string,string]): SpatialFace {
  const sorted = [...vertices].sort() as [string,string,string];
  return { id: faceId(sorted), type: "face", vertices: sorted, incidentCells: [] };
}
