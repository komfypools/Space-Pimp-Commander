import type { Vec3 } from "./types";
export const gridKey = (g: Vec3): string => g.map(v => Math.trunc(v)).join(",");
export const nodeId = (g: Vec3): string => `node:${gridKey(g)}`;
export function gridToWorld(g: Vec3, spacing = 1, origin: Vec3 = [0, 0, 0]): Vec3 {
  return [origin[0] + g[0] * spacing, origin[1] + g[1] * spacing, origin[2] + g[2] * spacing];
}
export function distance(a: Vec3, b: Vec3): number {
  return Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
}
export function signedTetraVolume(a: Vec3, b: Vec3, c: Vec3, d: Vec3): number {
  const ab = [b[0]-a[0], b[1]-a[1], b[2]-a[2]];
  const ac = [c[0]-a[0], c[1]-a[1], c[2]-a[2]];
  const ad = [d[0]-a[0], d[1]-a[1], d[2]-a[2]];
  const cross = [ac[1]*ad[2]-ac[2]*ad[1], ac[2]*ad[0]-ac[0]*ad[2], ac[0]*ad[1]-ac[1]*ad[0]];
  return (ab[0]*cross[0] + ab[1]*cross[1] + ab[2]*cross[2]) / 6;
}
