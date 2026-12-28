import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const canvas=document.querySelector("#view");
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x050b15);scene.fog=new THREE.FogExp2(0x071522,.018);
const camera=new THREE.PerspectiveCamera(38,innerWidth/innerHeight,.1,100);camera.position.set(10,7,13);
const orbit=new OrbitControls(camera,canvas);orbit.enableDamping=true;orbit.dampingFactor=.045;orbit.minDistance=3.2;orbit.maxDistance=32;orbit.target.set(0,0,0);
scene.add(new THREE.HemisphereLight(0xa8eaff,0x160c2d,1.45));
function area(color,intensity,pos){const l=new THREE.PointLight(color,intensity,40,1.6);l.position.set(...pos);scene.add(l)}
area(0x42f4d4,105,[5,5,7]);area(0x7564ff,125,[-7,1,-5]);area(0xff9cce,70,[1,-6,2]);
const key=new THREE.DirectionalLight(0xd9faff,2.2);key.position.set(-5,8,7);scene.add(key);
const specimen=new THREE.Group();scene.add(specimen);
const mat=(color,rough,metal,extra={})=>new THREE.MeshPhysicalMaterial({color,roughness:rough,metalness:metal,...extra});
const membrane=mat(0x51d9c7,.22,.08,{transparent:true,opacity:.53,side:THREE.DoubleSide,transmission:.28,thickness:.65,ior:1.34,clearcoat:1,clearcoatRoughness:.12,emissive:0x063c3b,emissiveIntensity:.7});
const lattice=mat(0x9bf8e7,.2,.42,{transparent:true,opacity:.92,emissive:0x167e78,emissiveIntensity:.8,clearcoat:1});
const dark=mat(0x171b49,.25,.3,{emissive:0x140c42,emissiveIntensity:.6});
const organ=mat(0x8b45d6,.18,.12,{emissive:0x5d1cba,emissiveIntensity:1.8,transmission:.18,thickness:1});
const gold=mat(0xf2bd78,.24,.72,{emissive:0x54220a,emissiveIntensity:.35});
const glow=mat(0x9effed,.12,.1,{emissive:0x3affd9,emissiveIntensity:3.2});
function add(geo,material,name){const m=new THREE.Mesh(geo,material);m.name=name;m.castShadow=true;m.receiveShadow=true;specimen.add(m);return m}
function surface(w,h,fn,material,name){const p=[],uv=[],idx=[];for(let j=0;j<=h;j++){const v=j/h;for(let i=0;i<=w;i++){const u=i/w,q=fn(u,v);p.push(q[0],q[1],q[2]);uv.push(u,v)}}for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=j*(w+1)+i,b=a+1,c=a+w+1,d=c+1;idx.push(a,c,b,b,c,d)}const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return add(g,material,name)}
// Primary carapace: a highly tessellated, asymmetric radiolarian shell.
const shell=surface(256,192,(u,v)=>{const th=u*Math.PI*2,ph=.025+(Math.PI-.05)*v;const wave=1+.055*Math.sin(th*11+ph*7)+.032*Math.cos(th*19-ph*13)+.018*Math.sin(ph*31+th*5);const r=3.05*wave;return [r*Math.sin(ph)*Math.cos(th)*1.05,r*Math.cos(ph)*.92,r*Math.sin(ph)*Math.sin(th)*.82]},membrane,"translucent living outer carapace");
shell.geometry.computeVertexNormals();
// Inner cellular organ, with a deeply folded surface.
const nucleus=surface(128,96,(u,v)=>{const th=u*Math.PI*2,ph=.02+(Math.PI-.04)*v;const r=1.53*(1+.10*Math.sin(th*8+ph*5)+.055*Math.cos(ph*17-th*4));return [r*Math.sin(ph)*Math.cos(th),r*Math.cos(ph)*.9,r*Math.sin(ph)*Math.sin(th)]},organ,"folded violet endoplasmic organ");
const innerCore=add(new THREE.IcosahedronGeometry(.82,5),dark,"dense central nucleus");innerCore.scale.set(1,1.16,.86);
// Fine geometric ribs over the shell, following longitudinal and latitudinal curves.
function line(points,r,material,name){const c=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));return add(new THREE.TubeGeometry(c,Math.max(32,points.length*3),r,7,false),material,name)}
for(let k=0;k<24;k++){const th=k/24*Math.PI*2,pts=[];for(let j=0;j<=48;j++){const ph=.08+(Math.PI-.16)*j/48;const r=3.08*(1+.055*Math.sin(th*11+ph*7)+.032*Math.cos(th*19-ph*13)+.018*Math.sin(ph*31+th*5));pts.push([r*Math.sin(ph)*Math.cos(th)*1.05,r*Math.cos(ph)*.92,r*Math.sin(ph)*Math.sin(th)*.82])}line(pts,.024,k%3===0?gold:lattice,"siliceous longitudinal lattice rib")}
for(let j=1;j<=12;j++){const ph=j/13*Math.PI,pts=[];for(let i=0;i<=128;i++){const th=i/128*Math.PI*2,r=3.08*(1+.055*Math.sin(th*11+ph*7)+.032*Math.cos(th*19-ph*13)+.018*Math.sin(ph*31+th*5));pts.push([r*Math.sin(ph)*Math.cos(th)*1.05,r*Math.cos(ph)*.92,r*Math.sin(ph)*Math.sin(th)*.82])}line(pts,.018,lattice,"circumferential silica seam")}
// Eight sweeping membrane sails, each a curved, veined biological fin.
for(let k=0;k<8;k++){const a=k*Math.PI/4;surface(40,20,(u,v)=>{const along=u,across=(v-.5)*2;const reach=2.5+1.15*Math.sin(along*Math.PI);const width=.12+.78*Math.sin(along*Math.PI)**.8;const x=(3.0+reach*along)*Math.cos(a)-across*width*Math.sin(a);const z=(3.0+reach*along)*Math.sin(a)+across*width*Math.cos(a);const y=.5*Math.sin(along*Math.PI*1.4)+across*.24*Math.sin(along*Math.PI)+.16*Math.sin(along*17+a*3)*Math.abs(across);return [x,y,z]},membrane,"iridescent sensory membrane sail");for(let v=-2;v<=2;v++){const pts=[];for(let i=0;i<=32;i++){const u=i/32,off=v*.18,reach=2.5+1.15*Math.sin(u*Math.PI),width=.12+.78*Math.sin(u*Math.PI)**.8,x=(3+reach*u)*Math.cos(a)-off*Math.sin(a),z=(3+reach*u)*Math.sin(a)+off*Math.cos(a),y=.5*Math.sin(u*Math.PI*1.4)+off*.24*Math.sin(u*Math.PI)+.16*Math.sin(u*17+a*3)*Math.abs(off/.36);pts.push([x,y,z])}line(pts,.012,lattice,"membrane vascular filament")}}
 // Twelve long, articulated-looking sensory tendrils with tapering ends and luminous nodes.
for(let k=0;k<12;k++){const a=k*Math.PI*2/12+.13,pts=[];for(let j=0;j<=64;j++){const t=j/64,r=3.0+4.0*t,swirl=.48*Math.sin(t*8+k*1.7),ang=a+swirl;pts.push([r*Math.cos(ang),.8*Math.sin(t*5+k)*t+1.1*t,r*Math.sin(ang)])}const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));const geo=new THREE.TubeGeometry(curve,128,.075,9,false);const tendril=add(geo,lattice,"long sensory cilium");const tip=pts[64];const bead=add(new THREE.SphereGeometry(.13,18,12),glow,"photoreceptive terminal organ");bead.position.set(...tip)}
// Fine cilia fringe around the organism's equatorial membrane.
for(let i=0;i<96;i++){const a=i/96*Math.PI*2,pts=[];for(let j=0;j<=8;j++){const t=j/8,r=3.08+t*.75;pts.push([r*Math.cos(a+.12*t),.13*Math.sin(i*2.3)+t*.12,r*Math.sin(a+.12*t)])}line(pts,.012,glow,"ultrafine sensory cilium")}
// Distributed luminous pores and small silica nodes, embedded rather than floating decorations.
for(let i=0;i<180;i++){const y=1-2*(i+.5)/180,rad=Math.sqrt(1-y*y),a=i*2.399963;const p=[3.1*rad*Math.cos(a),3.1*y*.92,3.1*rad*Math.sin(a)*.82];const bead=add(new THREE.SphereGeometry(.035+(i%5)*.006,8,6),i%7===0?gold:glow,"carapace photophore");bead.position.set(...p)}
// Root tendril collars and paired sensory pits.
for(let k=0;k<24;k++){const a=k*Math.PI*2/24;const p=[3.08*Math.cos(a),0,2.5*Math.sin(a)];const ring=add(new THREE.TorusGeometry(.11,.027,8,20),gold,"sensory pore collar");ring.position.set(...p);ring.rotation.y=-a}
const total=(()=>{let n=0;specimen.traverse(o=>{if(o.isMesh)n+=o.geometry.index?o.geometry.index.count/3:o.geometry.attributes.position.count/3});return Math.round(n)})();
document.querySelector("#tris").textContent=total.toLocaleString();
document.querySelector("#meshes").textContent=(()=>{let n=0;specimen.traverse(o=>{if(o.isMesh)n++});return n})();
let last=performance.now(),frames=0,elapsed=0;
function render(now){requestAnimationFrame(render);const dt=Math.min(.05,(now-last)/1000);last=now;elapsed+=dt;frames++;specimen.rotation.y+=dt*.055;specimen.rotation.x=Math.sin(now*.00012)*.035;orbit.update();renderer.render(scene,camera);if(elapsed>.5){document.querySelector("#fps").textContent=(frames/elapsed).toFixed(1);document.querySelector("#calls").textContent=renderer.info.render.calls;frames=0;elapsed=0}}
requestAnimationFrame(render);
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2))});
