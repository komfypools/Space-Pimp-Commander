import type { LatticeConfig, SpatialEdge, SpatialFace, SpatialNode, SubstrateStats, TetrahedronCell, Vec3 } from "./types";
import { createNode } from "./node";
import { connectUniformLattice, buildTetraTopology } from "./topology";
import { validateTopology } from "./validation";
import { diffuseTemperature } from "./dynamics";
import { createManifest } from "./serialization";
export class SpatialSubstrate {
  readonly config:LatticeConfig;
  readonly nodes=new Map<string,SpatialNode>();
  readonly edges:Map<string,SpatialEdge>;
  readonly faces:Map<string,SpatialFace>;
  readonly tetrahedra:Map<string,TetrahedronCell>;
  time=0;
  constructor(config:LatticeConfig){
    const spacing=config.spacing??1,origin:Vec3=config.origin??[0,0,0],dimensions=config.dimensions;
    if(dimensions.some(v=>!Number.isInteger(v)||v<1))throw new RangeError("dimensions must be positive integer cube counts");
    if(!(spacing>0)||!Number.isFinite(spacing))throw new RangeError("spacing must be finite and positive");
    this.config={dimensions,spacing,origin};
    for(let x=0;x<=dimensions[0];x++)for(let y=0;y<=dimensions[1];y++)for(let z=0;z<=dimensions[2];z++){
      const node=createNode([x,y,z],spacing,origin);this.nodes.set(node.id,node);
    }
    connectUniformLattice(this.nodes,dimensions);
    const topology=buildTetraTopology(this.nodes,dimensions);
    this.edges=topology.edges;this.faces=topology.faces;this.tetrahedra=topology.cells;
  }
  get stats():SubstrateStats{return {nodes:this.nodes.size,edges:this.edges.size,faces:this.faces.size,tetrahedra:this.tetrahedra.size,totalVolume:[...this.tetrahedra.values()].reduce((s,c)=>s+c.volume,0)};}
  validate(){return validateTopology(this.nodes,this.tetrahedra);}
  step(dt:number,diffusivity=0.08){diffuseTemperature(this.nodes,dt,diffusivity,this.config.spacing);this.time+=dt;}
  setTemperatureAt(grid:Vec3,value:number){if(!Number.isFinite(value))throw new RangeError("temperature must be finite");const node=this.nodes.get(`node:${grid.join(",")}`);if(!node)throw new RangeError("node coordinate is outside the substrate");node.state.temperature=value;}
  async toManifest(){return createManifest(this.config,this.nodes,this.edges,this.faces,this.tetrahedra);}
}
