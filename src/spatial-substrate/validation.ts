import type { SpatialNode,TetrahedronCell } from "./types";
import { signedTetraVolume } from "./coordinates";
export interface ValidationReport { valid:boolean; errors:string[]; checked:{nodes:number;tetrahedra:number}; }
export function validateTopology(nodes:Map<string,SpatialNode>,cells:Map<string,TetrahedronCell>):ValidationReport {
  const errors:string[]=[];
  for(const node of nodes.values()) {
    if(node.id!==`node:${node.grid.join(",")}`) errors.push(`unstable node id: ${node.id}`);
    if(new Set(node.neighborIds).size!==node.neighborIds.length) errors.push(`duplicate neighbors: ${node.id}`);
    for(const id of node.neighborIds) if(!nodes.has(id)) errors.push(`missing neighbor ${id} from ${node.id}`);
  }
  for(const cell of cells.values()) {
    const vertices=cell.vertices.map(id=>nodes.get(id));
    if(vertices.some(v=>!v)){errors.push(`missing vertex in ${cell.id}`);continue;}
    if(new Set(cell.vertices).size!==4) errors.push(`repeated vertex in ${cell.id}`);
    const volume=signedTetraVolume(vertices[0]!.position,vertices[1]!.position,vertices[2]!.position,vertices[3]!.position);
    if(!(volume>0)) errors.push(`non-positive volume in ${cell.id}`);
    if(Math.abs(volume-cell.volume)>1e-10) errors.push(`volume mismatch in ${cell.id}`);
  }
  return {valid:errors.length===0,errors,checked:{nodes:nodes.size,tetrahedra:cells.size}};
}
