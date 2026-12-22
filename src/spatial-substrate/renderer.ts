import { Color3, MeshBuilder, Scene, Vector3, type LinesMesh } from "@babylonjs/core";
import type { SpatialNode, SpatialEdge } from "./types";
/** Optional debug wireframe adapter; the substrate remains renderer-independent. */
export function createSubstrateWireframe(scene:Scene,nodes:Map<string,SpatialNode>,edges:Map<string,SpatialEdge>,name="spatial-substrate-wireframe"):LinesMesh {
  const lines:Vector3[][]=[];
  for(const edge of edges.values()) {
    const a=nodes.get(edge.endpoints[0])!,b=nodes.get(edge.endpoints[1])!;
    lines.push([new Vector3(...a.position),new Vector3(...b.position)]);
  }
  const mesh=MeshBuilder.CreateLineSystem(name,{lines,updatable:false},scene);
  mesh.color=new Color3(0.15,0.85,0.95);
  mesh.isPickable=false;
  return mesh;
}
