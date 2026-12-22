import { Color3, Mesh, Scene, VertexData } from "@babylonjs/core";
import type { SpatialNode, SpatialEdge } from "./types";
/** Optional debug wireframe adapter; the substrate remains renderer-independent. */
export function createSubstrateWireframe(scene:Scene,nodes:Map<string,SpatialNode>,edges:Map<string,SpatialEdge>,name="spatial-substrate-wireframe"):Mesh {
  const positions:number[]=[];
  for(const edge of edges.values()) {
    const a=nodes.get(edge.endpoints[0])!,b=nodes.get(edge.endpoints[1])!;
    positions.push(...a.position,...b.position);
  }
  const mesh=new Mesh(name,scene);
  const data=new VertexData(); data.positions=positions; data.indices=Array.from({length:positions.length/3},(_,i)=>i);
  data.applyToMesh(mesh); mesh.color= new Color3(0.15,0.85,0.95); mesh.isPickable=false;
  return mesh;
}
