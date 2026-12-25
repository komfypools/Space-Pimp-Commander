import { Engine, Scene, Vector3, Color4, HemisphericLight, DirectionalLight, ArcRotateCamera } from "@babylonjs/core";
import InitDVEBRClassic from "@divinevoxel/vlox-babylon/Init/Classic/InitDVEBRClassic";
import { StartRenderer } from "@divinevoxel/vlox/Init/StartRenderer";
import "./style.css";

const $ = id => document.getElementById(id);
const report = { build_id:"spc-vlox-runtime-2026-12-24-r1", engine:"@divinevoxel/vlox 0.0.86", renderer:"@divinevoxel/vlox-babylon 0.0.65 Classic", browser:navigator.userAgent, hardware_concurrency:navigator.hardwareConcurrency||null, shared_memory:false, workers:{world:1,mesher:1,generator:1}, startup_ms:null, fps_samples:[], errors:[], notes:["This is a real Vlox world runtime benchmark, not a GLB converter benchmark.","GitHub Pages cannot set COOP/COEP headers, so SharedArrayBuffer is disabled for this baseline."] };
let engine, scene, dver, workers=[], fpsTimer, frames=0, fpsStart=0, started=false;
function status(s){console.info("[VLOX]",s);$("status").textContent=s}
function show(){ $("report").textContent=JSON.stringify(report,null,2); }
function sampleFPS(){ if(!scene)return; frames++; const now=performance.now(); if(now-fpsStart>=1000){report.fps_samples.push(Number((frames*1000/(now-fpsStart)).toFixed(2)));$("fps").textContent=report.fps_samples.at(-1).toFixed(1);frames=0;fpsStart=now;show();}}
async function start(){
 if(started)return; started=true; $("start").disabled=true; const t0=performance.now();
 try{
  const canvas=document.createElement("canvas"); canvas.id="vloxCanvas"; $("view").replaceChildren(canvas);
  engine=new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true,antialias:true});
  scene=new Scene(engine); scene.clearColor=new Color4(.29,.43,.5,1);
  const camera=new ArcRotateCamera("vlox-camera",-Math.PI/2.2,1.08,90,new Vector3(0,35,0),scene); camera.attachControl(canvas,true); camera.lowerRadiusLimit=8; camera.upperRadiusLimit=180;
  const hemi=new HemisphericLight("hemi",new Vector3(0,1,0),scene); hemi.intensity=.9;
  const sun=new DirectionalLight("sun",new Vector3(-.5,-1,.35),scene); sun.position.set(40,80,-30); sun.intensity=1.5;
  engine.runRenderLoop(()=>{scene.render();sampleFPS()}); addEventListener("resize",()=>engine.resize());
  status("Babylon scene ready; preparing Vlox workers…");
  status("Creating Vlox world, generator and mesher workers…");
  const worldWorker=new Worker(new URL("./workers/world.js",import.meta.url),{type:"module"});
  const mesherWorker=new Worker(new URL("./workers/mesher.js",import.meta.url),{type:"module"});
  const generatorWorker=new Worker(new URL("./workers/generator.js",import.meta.url),{type:"module"});
  workers=[worldWorker,mesherWorker,generatorWorker];
  for(const [name,w] of [["world",worldWorker],["mesher",mesherWorker],["generator",generatorWorker]]){w.addEventListener("error",e=>{report.errors.push(name+": "+(e.message||"worker error"));show();status("Vlox worker error: "+name)});}
  const textureData=[{id:"spc_voxel",base64:"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j7ioAAAAASUVORK5CYII="}];
  const voxels=[{id:"spc_voxel",properties:{dve_model_data:{id:"dve_simple_cube",modSchema:[],modRelationSchema:[],inputs:{"*":{texture:"spc_voxel"}}}}}];
  status("Workers created; initializing Babylon Vlox renderer…");
  const renderer=await InitDVEBRClassic({textureTypes:[],substances:[],scene,textureData});
  status("Babylon Vlox renderer ready; initializing Vlox core…");
  dver=await StartRenderer({renderer,worldWorker,mesherWorkers:[mesherWorker],generatorWorkers:[generatorWorker],voxels,memoryAndCPU:{useSharedMemory:false}});
  status("Vlox core ready; starting world generation…");
  await dver.threads.world.runTask("start-world",[]);
  report.startup_ms=Number((performance.now()-t0).toFixed(2)); $("startup").textContent=report.startup_ms.toFixed(0)+" ms"; $("engine").textContent="Vlox"; $("threads").textContent="3 workers";
  $("copy").disabled=false; fpsStart=performance.now(); status("Vlox world started. Drag to orbit; pinch/wheel to zoom. Leave it running to collect FPS samples."); show();
 }catch(error){report.errors.push(String(error.stack||error));status("Vlox initialization failed: "+error.message);show();$("start").disabled=false;started=false;}
}
$("start").addEventListener("click",start);
$("copy").addEventListener("click",async()=>{await navigator.clipboard.writeText(JSON.stringify(report,null,2));status("Report copied.");});
$("reset").addEventListener("click",()=>location.reload());
