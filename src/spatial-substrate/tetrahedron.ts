import type { SpatialFace, SpatialNode, TetrahedronCell } from "./types";
import { signedTetraVolume } from "./coordinates";
import { faceId } from "./face";
export function createTetrahedron(id: string, input: readonly [SpatialNode,SpatialNode,SpatialNode,SpatialNode], faces: Map<string,SpatialFace>): TetrahedronCell {
  let nodes = [...input];
  let volume = signedTetraVolume(nodes[0].position,nodes[1].position,nodes[2].position,nodes[3].position);
  if (volume < 0) { [nodes[0],nodes[1]] = [nodes[1],nodes[0]]; volume = -volume; }
  const triples = [[0,1,2],[0,1,3],[0,2,3],[1,2,3]] as const;
  const faceIds = triples.map(([a,b,c]) => {
    const ids = [nodes[a].id,nodes[b].id,nodes[c].id] as [string,string,string];
    const key = faceId(ids);
    let face = faces.get(key);
    if (!face) { face = { id:key, type:"face", vertices:[...ids].sort() as [string,string,string], incidentCells:[] }; faces.set(key,face); }
    face.incidentCells.push(id);
    return key;
  }) as [string,string,string,string];
  return { id, type:"tetrahedron", vertices:nodes.map(n=>n.id) as [string,string,string,string], faces:faceIds, volume, material:"vacuum" };
}
