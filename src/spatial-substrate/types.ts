export type Vec3 = readonly [number, number, number];
export type ElementType = "node" | "edge" | "face" | "tetrahedron";
export interface SpatialNode { id: string; type: "node"; grid: Vec3; position: Vec3; neighborIds: string[]; state: NodeState; }
export interface NodeState { material: string; temperature: number; energy: number; velocity: Vec3; active: boolean; }
export interface SpatialEdge { id: string; type: "edge"; kind: "uniform-lattice-link" | "tetrahedral-diagonal"; endpoints: readonly [string, string]; length: number; }
export interface SpatialFace { id: string; type: "face"; vertices: readonly [string, string, string]; incidentCells: string[]; }
export interface TetrahedronCell { id: string; type: "tetrahedron"; vertices: readonly [string, string, string, string]; faces: readonly [string, string, string, string]; volume: number; material: string; }
export interface LatticeConfig { dimensions: Vec3; spacing?: number; origin?: Vec3; }
export interface SubstrateStats { nodes: number; edges: number; faces: number; tetrahedra: number; totalVolume: number; }
