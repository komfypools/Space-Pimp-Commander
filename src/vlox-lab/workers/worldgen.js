import { WorldGeneration } from "@divinevoxel/vlox/Tasks/WorldGeneration/WorldGeneration";
import { WorldSpaces } from "@divinevoxel/vlox/World/WorldSpaces";
export class WorldGen {
 static instance;
 brush;
 constructor(){if(WorldGen.instance)return WorldGen.instance;WorldGen.instance=this;}
 init(){this.brush=WorldGeneration.getBrush();}
 async generate(dimension,cx,y,cz){
  const brush=this.brush; brush.start(dimension,cx,y,cz);
  const width=WorldSpaces.section.bounds.x,depth=WorldSpaces.section.bounds.z;
  const startY=30+Math.floor(3*Math.sin(cx*.025)+3*Math.cos(cz*.025));
  brush.setId("spc_voxel");
  for(let x=cx;x<cx+width;x++)for(let z=cz;z<cz+depth;z++)brush.setXYZ(x,startY+y,z)?.paint();
  brush.stop();
 }
 async decorate(dimension,cx,y,cz){}
}
