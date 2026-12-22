import type { LatticeConfig, SpatialEdge, SpatialFace, SpatialNode, TetrahedronCell } from "./types";
import { contentHash } from "./integrity";
export interface SubstrateManifest {
  schema:"spc.spatial-substrate/0.1";
  config:LatticeConfig;
  elements:{nodes:SpatialNode[];edges:SpatialEdge[];faces:SpatialFace[];tetrahedra:TetrahedronCell[]};
  hashes:{nodes:string;edges:string;faces:string;tetrahedra:string};
}
export async function createManifest(config:LatticeConfig,nodes:Map<string,SpatialNode>,edges:Map<string,SpatialEdge>,faces:Map<string,SpatialFace>,cells:Map<string,TetrahedronCell>):Promise<SubstrateManifest>{
  const elements={nodes:[...nodes.values()],edges:[...edges.values()],faces:[...faces.values()],tetrahedra:[...cells.values()]};
  return {schema:"spc.spatial-substrate/0.1",config,elements,hashes:{
    nodes:await contentHash({items:elements.nodes}),edges:await contentHash({items:elements.edges}),
    faces:await contentHash({items:elements.faces}),tetrahedra:await contentHash({items:elements.tetrahedra})
  }};
}
