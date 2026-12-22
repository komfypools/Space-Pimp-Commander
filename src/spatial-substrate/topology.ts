import type { SpatialEdge, SpatialFace, SpatialNode, TetrahedronCell, Vec3 } from "./types";
import { createEdge } from "./edge";
import { createTetrahedron } from "./tetrahedron";
export interface Topology { edges: Map<string,SpatialEdge>; faces: Map<string,SpatialFace>; cells: Map<string,TetrahedronCell>; }
const PERMUTATIONS: Vec3[] = [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
export function connect26(nodes: Map<string,SpatialNode>, _dimensions: Vec3): void {
  const offsets: Vec3[] = [];
  for(let x=-1;x<=1;x++) for(let y=-1;y<=1;y++) for(let z=-1;z<=1;z++) if(x||y||z) offsets.push([x,y,z]);
  for(const node of nodes.values()) {
    const [x,y,z] = node.grid;
    node.neighborIds = offsets.map(([dx,dy,dz])=>nodes.get(`node:${x+dx},${y+dy},${z+dz}`)?.id).filter((v):v is string=>!!v).sort();
  }
}
export function buildTetraTopology(nodes: Map<string,SpatialNode>, dimensions: Vec3): Topology {
  const edges = new Map<string,SpatialEdge>(), faces = new Map<string,SpatialFace>(), cells = new Map<string,TetrahedronCell>();
  // Every local substrate connection is a first-class edge, even if a particular
  // tetrahedral diagonalization does not use that edge in one of its cells.
  for(const node of nodes.values()) for(const neighborId of node.neighborIds) {
    const neighbor=nodes.get(neighborId)!;
    const edge=createEdge(node,neighbor); edges.set(edge.id,edge);
  }
  const [nx,ny,nz] = dimensions;
  for(let x=0;x<nx;x++) for(let y=0;y<ny;y++) for(let z=0;z<nz;z++) {
    for(let p=0;p<6;p++) {
      const perm = PERMUTATIONS[p];
      const g0: Vec3 = [x,y,z];
      const g1 = [...g0] as [number,number,number]; g1[perm[0]]++;
      const g2 = [...g1] as [number,number,number]; g2[perm[1]]++;
      const g3: Vec3 = [x+1,y+1,z+1];
      const points = [g0,g1,g2,g3].map(g=>nodes.get(`node:${g.join(",")}`)!);
      const id = `tet:${x},${y},${z}:${p}`;
      const cell = createTetrahedron(id,points as [SpatialNode,SpatialNode,SpatialNode,SpatialNode],faces);
      cells.set(id,cell);
      for(const [a,b] of [[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]]) {
        const edge = createEdge(points[a],points[b]); edges.set(edge.id,edge);
      }
    }
  }
  return { edges, faces, cells };
}
