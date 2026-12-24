#!/usr/bin/env python3
"""Fix campaign 2/8 stall: single finish, non-blocking archive, safe shadows."""
from pathlib import Path
import re, subprocess, sys

path = Path("combined-frontier.html")
text = path.read_text(encoding="utf-8")
if "campaignFinishing" in text and "stage timer owns finish" in text:
    print("already fixed")
    sys.exit(0)

m = re.search(r"(<script(?![^>]*src=)[^>]*>)([\s\S]*?)(</script>)", text, re.I)
if not m:
    raise SystemExit("no script")
pre, s, post = m.group(1), m.group(2), m.group(3)

def req(old, new, label):
    global s
    if old not in s:
        raise SystemExit("missing " + label)
    s = s.replace(old, new, 1)

req(
    "let engine,scene,camera,shadowGen,vls,world=null,chunkEntries=[],timer=null,stats=[],start=0,last=0,rafTick=0,actorRoots=[],actorBatchMeshes=[],lights=[],particleSystem=null,currentTier='high',currentProfile='custom',passBase='',campaign=null,campaignIndex=0;",
    "let engine,scene,camera,shadowGen,vls,world=null,chunkEntries=[],timer=null,stats=[],start=0,last=0,rafTick=0,actorRoots=[],actorBatchMeshes=[],lights=[],particleSystem=null,currentTier='high',currentProfile='custom',passBase='',campaign=null,campaignIndex=0,campaignFinishing=false;",
    "vars",
)

req(
    "if(timer&&now-start>=15000)finish()",
    "/* stage timer owns finish(); avoid double-invoke with setTimeout */",
    "loop",
)

req(
    "if($('fxShadows').checked){shadowGen=new BABYLON.ShadowGenerator(2048,scene.lights.find(l=>l.name==='sun'));shadowGen.useBlurExponentialShadowMap=true;shadowGen.blurKernel=12;shadowGen.addShadowCaster(treeTrunk,false);shadowGen.addShadowCaster(house,false);ground.receiveShadows=true}",
    "if($('fxShadows').checked){try{const sunLight=scene.lights.find(l=>l.name==='sun');if(sunLight){const mapSize=(navigator.deviceMemory&&navigator.deviceMemory<=4)||/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent||'')?1024:2048;shadowGen=new BABYLON.ShadowGenerator(mapSize,sunLight);shadowGen.useBlurExponentialShadowMap=true;shadowGen.blurKernel=mapSize<=1024?8:12;shadowGen.addShadowCaster(treeTrunk,false);shadowGen.addShadowCaster(house,false);ground.receiveShadows=true}}catch(e){report.errors.push('Shadows '+e.message);shadowGen=null}}",
    "shadows",
)

req(
    "if(runStatus==='completed')status('Pass complete and archived · '+record.fps_avg+' avg FPS · '+record.frame_time_p95_ms+' ms p95.')",
    "if(runStatus==='completed'&&!campaign)status('Pass complete and archived · '+record.fps_avg+' avg FPS · '+record.frame_time_p95_ms+' ms p95.')",
    "status",
)

def extract(src, start):
    i = src.find(start)
    if i < 0: return None, -1, -1
    j = src.find("{", i)
    depth = 0
    k = j
    while k < len(src):
        if src[k] == "{": depth += 1
        elif src[k] == "}":
            depth -= 1
            if depth == 0:
                return src[i:k+1], i, k+1
        k += 1
    return None, -1, -1

old_finish, a, b = extract(s, "async function finish()")
if not old_finish:
    raise SystemExit("no finish")
new_finish = """async function finish(){if(!timer||campaignFinishing)return;campaignFinishing=true;clearTimeout(timer);timer=null;report.measurement_complete=true;report.run_status='completed';const a=stats.filter(x=>x>0&&Number.isFinite(x)).sort((x,y)=>x-y);report.duration_ms=Math.round(performance.now()-start);report.sample_count=a.length;report.fps_avg=report.duration_ms>0?+(a.length*1000/report.duration_ms).toFixed(2):null;report.fps_min=a.length?+(1000/a[a.length-1]).toFixed(2):null;report.frame_time_mean_ms=a.length?+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(2):null;report.frame_time_p50_ms=a.length?+a[Math.floor(a.length*.5)].toFixed(2):null;report.frame_time_p95_ms=a.length?+a[Math.min(a.length-1,Math.floor(a.length*.95))].toFixed(2):null;report.draw_meshes=scene?scene.meshes.length:0;report.run_history.push({run_id:activeRunId,pass:report.pass,profile:currentProfile,tier:currentTier,avgFps:report.fps_avg,minFps:report.fps_min,p50Ms:report.frame_time_p50_ms,p95Ms:report.frame_time_p95_ms,buildMs:report.build_ms,drawMeshes:report.draw_meshes,settings:{shadows:$('fxShadows').checked,lights:$('fxLights').checked,volumetric:$('fxVls').checked,particles:$('fxParticles').checked,pbr:$('fxPbr').checked}});ui();show();
const archivePromise=saveActiveRun('completed');
const inCampaign=!!campaign;
if(inCampaign){campaignIndex++;if(campaignIndex<campaign.length){status('Campaign '+(campaignIndex+1)+'/'+campaign.length+' · next: '+campaign[campaignIndex].name+' · avg '+report.fps_avg+' FPS');campaignFinishing=false;setTimeout(()=>{try{launchCampaignStage()}catch(e){report.errors.push('Campaign stage launch: '+e.message);status('Campaign aborted at stage '+(campaignIndex+1)+': '+e.message);show();campaign=null;setCampaignControls(false);campaignFinishing=false}},400)}else{report.campaign_summary=report.run_history.slice(-campaignStages.length);const n=report.campaign_summary.length;campaign=null;setCampaignControls(false);show();status('COMPLETE CAMPAIGN FINISHED · '+n+' stages archived. Copy the final JSON report or export the archive.');campaignFinishing=false}}else{campaignFinishing=false}
try{await Promise.race([archivePromise,new Promise(r=>setTimeout(r,2000))])}catch(e){report.errors.push('Archive: '+e.message)}}"""
s = s[:a] + new_finish + s[b:]

old_launch, a, b = extract(s, "function launchCampaignStage()")
if not old_launch:
    raise SystemExit("no launch")
new_launch = """function launchCampaignStage(){if(!campaign)return;const st=campaign[campaignIndex];if(!st){status('Campaign aborted: missing stage '+campaignIndex);campaign=null;setCampaignControls(false);return}try{currentProfile=st.profile;$('fxShadows').checked=['shadows','full'].includes(st.profile);$('fxLights').checked=['lights','full'].includes(st.profile);$('fxVls').checked=['volumetric','full'].includes(st.profile);$('fxParticles').checked=st.profile==='full';$('fxPbr').checked=true;status('Campaign '+(campaignIndex+1)+'/'+campaign.length+' · building '+st.name+'…');runTier(st.tier,true);setCampaignControls(true);let removed=0,edits=0,remesh=0,affected=0;if(world){const spacing=Math.max(6,Math.min(world.nx,world.nz)*.035);for(let i=-2;i<=2;i++){const d=damage(i*spacing);removed+=d.removed;edits+=d.edit;remesh+=d.remesh;affected+=d.affected}}report.edit_ms=+edits.toFixed(2);report.remesh_ms=+remesh.toFixed(2);report.removed_voxels=removed;report.affected_chunks=affected;report.features.campaignDestruction={separateCraterEdits:5,removedVoxels:removed,chunkRemeshOperations:affected,editMs:report.edit_ms,remeshMs:report.remesh_ms,verified:removed>0};report.pass=st.name+' · '+(campaignIndex+1)+'/'+campaign.length;stats=[];clearTimeout(timer);campaignFinishing=false;start=last=performance.now();timer=setTimeout(finish,15000);show();status('Campaign '+(campaignIndex+1)+'/'+campaign.length+' · '+st.name+' · measuring 15 seconds.')}catch(e){report.errors.push('Campaign stage '+(campaignIndex+1)+': '+e.message);status('Campaign stage '+(campaignIndex+1)+' failed: '+e.message+' · continuing…');show();campaignIndex++;if(campaign&&campaignIndex<campaign.length){setTimeout(()=>{try{launchCampaignStage()}catch(err){report.errors.push(String(err));campaign=null;setCampaignControls(false)}},500)}else{campaign=null;setCampaignControls(false)}}}"""
s = s[:a] + new_launch + s[b:]

out = text[:m.start()] + pre + s + post + text[m.end():]
path.write_text(out, encoding="utf-8")

body = re.findall(r"<script(?![^>]*src=)[^>]*>([\s\S]*?)</script>", out, re.I)[0]
Path("/tmp/check_cf.js").write_text(body)
r = subprocess.run(["node", "--check", "/tmp/check_cf.js"], capture_output=True, text=True)
if r.returncode:
    print(r.stderr)
    sys.exit(1)
print("patched ok", path.stat().st_size)
