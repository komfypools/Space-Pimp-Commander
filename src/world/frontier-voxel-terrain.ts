import { Color3, Mesh, PBRMaterial, Scene, VertexData } from "@babylonjs/core";

export interface FrontierVoxelTerrain {
  chunks: Mesh[];
  cells: number;
  exposedFaces: number;
  pitch: number;
}

function hash(x:number,z:number,seed:number):number {
  const n=Math.sin(x*127.1+z*311.7+seed*74.7)*43758.5453123;
  return (n-Math.floor(n))*2-1;
}
function noise(x:number,z:number,seed:number):number {
  const ix=Math.floor(x), iz=Math.floor(z), fx=x-ix, fz=z-iz;
  const sx=fx*fx*(3-2*fx), sz=fz*fz*(3-2*fz);
  const a=hash(ix,iz,seed), b=hash(ix+1,iz,seed);
  const c=hash(ix,iz+1,seed), d=hash(ix+1,iz+1,seed);
  return (a+(b-a)*sx)*(1-sz)+(c+(d-c)*sx)*sz;
}
function elevation(x:number,z:number,seed:number):number {
  const broad=noise(x*.026,z*.026,seed)*.62;
  const dune=noise(x*.075,z*.075,seed+13)*.30;
  const wash=noise(x*.22,z*.22,seed+29)*.12;
  const gullies=Math.max(0,noise(x*.043+8,z*.043-3,seed+47))*.28;
  return Math.round((broad+dune+wash-gullies)*4)*.25;
}
function pushFace(p:number[],c:number[],i:number[],vertices:number[][],color:number[]) {
  const base=p.length/3;
  for(const v of vertices){p.push(v[0],v[1],v[2]);c.push(color[0],color[1],color[2],1);}
  i.push(base,base+1,base+2,base,base+2,base+3);
}
export function createFrontierVoxelTerrain(scene:Scene,material:PBRMaterial,options:{pitch?:number;extent?:number}={}):FrontierVoxelTerrain {
  // 0.5 m terrain voxels. The top and every exposed vertical face are real
  // geometry; this is a volumetric stepped field, not a subdivided plane.
  const pitch=options.pitch??.5, extent=options.extent??90, cellsPerAxis=Math.round(extent/pitch), half=extent/2;
  const heights=new Float32Array(cellsPerAxis*cellsPerAxis);
  for(let z=0;z<cellsPerAxis;z++) for(let x=0;x<cellsPerAxis;x++){
    const wx=(x+.5)*pitch-half, wz=(z+.5)*pitch-half;
    heights[z*cellsPerAxis+x]=elevation(wx,wz,73129);
  }
  const chunks:Mesh[]=[];
  let exposedFaces=0;
  const chunk=24;
  for(let cz=0;cz<cellsPerAxis;cz+=chunk) for(let cx=0;cx<cellsPerAxis;cx+=chunk){
    const p:number[]=[], c:number[]=[], idx:number[]=[];
    const zEnd=Math.min(cellsPerAxis,cz+chunk), xEnd=Math.min(cellsPerAxis,cx+chunk);
    for(let z=cz;z<zEnd;z++) for(let x=cx;x<xEnd;x++){
      const h=heights[z*cellsPerAxis+x], x0=x*pitch-half, x1=x0+pitch, z0=z*pitch-half, z1=z0+pitch;
      const n=noise(x*.17,z*.17,73130), fleck=noise(x*.53,z*.53,73131);
      const shade=Math.max(.72,Math.min(1.18,1+n*.12+fleck*.07));
      const color=[.67*shade,.37*shade,.245*shade];
      pushFace(p,c,idx,[[x0,h,z0],[x0,h,z1],[x1,h,z1],[x1,h,z0]],color); exposedFaces++;
      const neighbors=[
        {h:x>0?heights[z*cellsPerAxis+x-1]:-2,v:[[x0,h,z0],[x0,h,z1],[x0,Math.max(-2,h-0.01),z1],[x0,Math.max(-2,h-0.01),z0]]},
        {h:x+1<cellsPerAxis?heights[z*cellsPerAxis+x+1]:-2,v:[[x1,h,z1],[x1,h,z0],[x1,Math.max(-2,h-0.01),z0],[x1,Math.max(-2,h-0.01),z1]]},
        {h:z>0?heights[(z-1)*cellsPerAxis+x]:-2,v:[[x1,h,z0],[x0,h,z0],[x0,Math.max(-2,h-0.01),z0],[x1,Math.max(-2,h-0.01),z0]]},
        {h:z+1<cellsPerAxis?heights[(z+1)*cellsPerAxis+x]:-2,v:[[x0,h,z1],[x1,h,z1],[x1,Math.max(-2,h-0.01),z1],[x0,Math.max(-2,h-0.01),z1]]}
      ];
      for(const edge of neighbors){
        if(h-edge.h<=.24) continue;
        const low=Math.max(-2,edge.h);
        const v=edge.v.map((point,k)=>[point[0],k<2?h:low,point[2]]);
        const side=[color[0]*.73,color[1]*.70,color[2]*.67];
        pushFace(p,c,idx,v,side); exposedFaces++;
      }
    }
    const mesh=new Mesh(`pimpala-voxel-ground-${cx}-${cz}`,scene);
    const data=new VertexData(); data.positions=p; data.indices=idx; data.colors=c;
    const normals:number[]=[]; VertexData.ComputeNormals(p,idx,normals); data.normals=normals;
    data.applyToMesh(mesh,false); mesh.material=material; mesh.checkCollisions=true;
    mesh.isPickable=false; mesh.receiveShadows=true;
    mesh.metadata={worldObjectId:`terrain.voxel.chunk.${cx}.${cz}`,objectType:"voxel-terrain-chunk",voxelPitch:pitch,editable:true,cellCount:(xEnd-cx)*(zEnd-cz)};
    chunks.push(mesh);
  }
  return {chunks,cells:cellsPerAxis*cellsPerAxis,exposedFaces,pitch};
}

export function createVoxelMountainRange(scene:Scene,name:string,cx:number,cz:number,width:number,depth:number,rotation:number,seed:number):Mesh {
  const pitch=1.25, nx=Math.ceil(width/pitch), nz=Math.ceil(depth/pitch), heights=new Float32Array(nx*nz);
  const cos=Math.cos(rotation), sin=Math.sin(rotation);
  const hAt=(x:number,z:number)=>{
    const u=x/nx*2-1,v=z/nz*2-1;
    const warp=noise(u*2.1+seed,v*2.7-seed,seed+3)*.15;
    const ridge=noise((u+warp)*3.3,v*2.4,seed+11);
    const detail=noise((u+warp)*5.2+8,v*4.5,seed+29);
    const foothill=Math.max(0,1-Math.abs(v)*.9);
    const crest=Math.pow(Math.max(0,1-Math.abs(v-warp*.11)/.82),1.35);
    const height=foothill*crest*(.52+Math.max(0,ridge)*.58+(1-Math.abs(detail))*.20)*(17+5*noise(u*1.6,v*1.8,seed+47));
    return Math.round(Math.max(0,height)*2)*.5;
  };
  for(let z=0;z<nz;z++) for(let x=0;x<nx;x++) heights[z*nx+x]=hAt(x,z);
  const p:number[]=[],colors:number[]=[],indices:number[]=[];
  const face=(v:number[][],color:number[])=>{
    const base=p.length/3;
    for(const q of v){p.push(q[0],q[1],q[2]);colors.push(color[0],color[1],color[2],1);}
    indices.push(base,base+1,base+2,base,base+2,base+3);
  };
  for(let z=0;z<nz;z++) for(let x=0;x<nx;x++){
    const h=heights[z*nx+x]; if(h<.25) continue;
    const lx=(x-nx/2)*pitch,lz=(z-nz/2)*pitch;
    const x0=cx+lx*cos-lz*sin,x1=cx+(lx+pitch)*cos-lz*sin;
    const x2=cx+(lx+pitch)*cos-(lz+pitch)*sin,x3=cx+lx*cos-(lz+pitch)*sin;
    const z0=cz+lx*sin+lz*cos,z1=cz+(lx+pitch)*sin+lz*cos;
    const z2=cz+(lx+pitch)*sin+(lz+pitch)*cos,z3=cz+lx*sin+(lz+pitch)*cos;
    const elev=Math.min(1,h/23), shade=.88+noise(x*.18,z*.18,seed+71)*.13;
    const col=[(.43+elev*.29)*shade,(.22+elev*.22)*shade,(.16+elev*.16)*shade];
    face([[x0,h,z0],[x3,h,z3],[x2,h,z2],[x1,h,z1]],col);
    const sides=[
      {n:x?heights[z*nx+x-1]:0,v:[[x0,h,z0],[x3,h,z3],[x3,0,z3],[x0,0,z0]]},
      {n:x+1<nx?heights[z*nx+x+1]:0,v:[[x1,h,z1],[x2,h,z2],[x2,0,z2],[x1,0,z1]]},
      {n:z?heights[(z-1)*nx+x]:0,v:[[x0,h,z0],[x1,h,z1],[x1,0,z1],[x0,0,z0]]},
      {n:z+1<nz?heights[(z+1)*nx+x]:0,v:[[x3,h,z3],[x2,h,z2],[x2,0,z2],[x3,0,z3]]}
    ];
    for(const s of sides) if(h-s.n>.24){
      const low=Math.max(0,s.n);
      const v=s.v.map((q,k)=>[q[0],k<2?h:low,q[2]]);
      face(v,[col[0]*.68,col[1]*.65,col[2]*.62]);
    }
  }
  const mesh=new Mesh("voxel-"+name,scene),data=new VertexData();
  data.positions=p;data.indices=indices;data.colors=colors;
  const normals:number[]=[];VertexData.ComputeNormals(p,indices,normals);data.normals=normals;
  data.applyToMesh(mesh,false);mesh.material=materialForVoxelMountains(scene);mesh.useVertexColors=true;
  mesh.isPickable=false;mesh.checkCollisions=false;mesh.receiveShadows=true;
  mesh.metadata={worldObjectId:"pimpala.voxel-mountain."+name,objectType:"voxel-mountain",voxelPitch:pitch,voxelColumns:nx*nz};
  return mesh;
}
function materialForVoxelMountains(scene:Scene):PBRMaterial {
  const m=new PBRMaterial("voxel mountain sandstone",scene);
  m.albedoColor=new (requireColor3())(1,1,1);m.roughness=1;return m;
}
function requireColor3():typeof import("@babylonjs/core").Color3 {
  // Kept as a local accessor so the voxel module needs no scene-global state.
  return Color3;
}
