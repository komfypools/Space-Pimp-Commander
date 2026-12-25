import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import "./lab.css";

const BASE = import.meta.env.BASE_URL;
let ASSETS = {};
let manifest = null;
const $ = id => document.getElementById(id);
const loader = new GLTFLoader();
let sourceScene = null, sourceInfo = null, voxelData = null;
let sourceViewer = null, voxelViewer = null, voxelGroup = null;
let conversionStats = null;

function makeViewer(host) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101b23);
  scene.add(new THREE.HemisphereLight(0xd9efff, 0x34404a, 2.0));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(5, 8, 6); scene.add(key);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.01, 10000);
  camera.position.set(5, 4, 6);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.replaceChildren(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.07;
  const resize = () => { const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight); camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h, false); };
  const observer = new ResizeObserver(resize); observer.observe(host); resize();
  let active = true;
  const draw = () => { if (!active) return; controls.update(); renderer.render(scene, camera); requestAnimationFrame(draw); };
  draw();
  return { scene, camera, renderer, controls, frame(object) {
    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
    controls.target.copy(center);
    const span = Math.max(size.x, size.y, size.z, 0.5);
    camera.position.copy(center).add(new THREE.Vector3(span * 1.7, span * 1.2, span * 1.9));
    camera.near = Math.max(0.001, span / 1000); camera.far = span * 100; camera.updateProjectionMatrix(); controls.update();
  }, dispose() { active = false; observer.disconnect(); controls.dispose(); renderer.dispose(); } };
}
function initViewers() {
  sourceViewer?.dispose(); voxelViewer?.dispose();
  sourceViewer = makeViewer($("sourceView")); voxelViewer = makeViewer($("voxelView"));
  voxelGroup = new THREE.Group(); voxelViewer.scene.add(voxelGroup);
}
function countTriangles(mesh) {
  const geometry = mesh.geometry;
  if (geometry.index) return geometry.index.count / 3;
  return (geometry.attributes.position?.count || 0) / 3;
}
function inspect(root, asset) {
  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(root);
  const size = bounds.getSize(new THREE.Vector3());
  let meshes = 0, triangles = 0, materials = new Set(), vertices = 0;
  root.traverse(node => { if (!node.isMesh) return; meshes++; triangles += countTriangles(node); vertices += node.geometry.attributes.position?.count || 0; for (const m of (Array.isArray(node.material) ? node.material : [node.material])) if (m) materials.add(m); });
  return { id: asset.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase(), file: asset.name, source: asset.source, license: asset.license, family: asset.family, description: asset.description, manifest_triangles: asset.triangles_manifest, bounds: { min: bounds.min.toArray(), max: bounds.max.toArray(), size: size.toArray() }, meshes, triangles, vertices, materials: [...materials].map((m, i) => ({ index: i, name: m.name || "material-" + i, color: m.color?.getHexString() || "ffffff", metalness: m.metalness ?? 0, roughness: m.roughness ?? 1 })) };
}
function cloneForSource(root) {
  const clone = root.clone(true);
  clone.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
  return clone;
}
function loadAsset() {
  const asset = ASSETS[$("model").value];
  if (!asset) return;
  $("sourceState").textContent = "Loading…"; $("load").disabled = true; $("convert").disabled = true; $("export").disabled = true;
  $("sourceStats").textContent = "Fetching and parsing GLB…";
  loader.load(asset.url, gltf => {
    sourceScene = gltf.scene;
    sourceInfo = inspect(sourceScene, asset);
    sourceViewer.scene.add(cloneForSource(sourceScene)); sourceViewer.frame(sourceScene);
    $("sourceState").textContent = "Loaded · " + sourceInfo.meshes + " meshes";
    $("sourceStats").textContent = sourceInfo.triangles.toLocaleString() + " triangles · " + sourceInfo.materials.length + " materials · " + sourceInfo.bounds.size.map(v => v.toFixed(2)).join(" × ") + " m";
    $("assetId").value = "spc.asset." + asset.name.replace(/\.glb$/i, "").replace(/[^a-z0-9]+/gi, "-");
    $("report").textContent = JSON.stringify({ source: sourceInfo, conversion: "not run" }, null, 2);
    $("convert").disabled = false; $("load").disabled = false;
  }, undefined, error => { $("sourceState").textContent = "Load failed"; $("sourceStats").textContent = String(error); $("report").textContent = String(error); $("load").disabled = false; });
}
// Separating-axis triangle/AABB overlap test (box axes, triangle plane, and 9 edge-cross axes).
function triangleBoxOverlap(a, b, c, cx, cy, cz, half) {
  const v = [
    [a.x-cx,a.y-cy,a.z-cz],
    [b.x-cx,b.y-cy,b.z-cz],
    [c.x-cx,c.y-cy,c.z-cz]
  ];
  for (let axis=0; axis<3; axis++) {
    const lo=Math.min(v[0][axis],v[1][axis],v[2][axis]);
    const hi=Math.max(v[0][axis],v[1][axis],v[2][axis]);
    if (lo>half || hi< -half) return false;
  }
  const edges=[
    [v[1][0]-v[0][0],v[1][1]-v[0][1],v[1][2]-v[0][2]],
    [v[2][0]-v[1][0],v[2][1]-v[1][1],v[2][2]-v[1][2]],
    [v[0][0]-v[2][0],v[0][1]-v[2][1],v[0][2]-v[2][2]]
  ];
  const normal=[
    edges[0][1]*edges[1][2]-edges[0][2]*edges[1][1],
    edges[0][2]*edges[1][0]-edges[0][0]*edges[1][2],
    edges[0][0]*edges[1][1]-edges[0][1]*edges[1][0]
  ];
  const plane=normal[0]*v[0][0]+normal[1]*v[0][1]+normal[2]*v[0][2];
  const radius=half*(Math.abs(normal[0])+Math.abs(normal[1])+Math.abs(normal[2]));
  if (Math.abs(plane)>radius) return false;
  for (const e of edges) for (let axis=0;axis<3;axis++) {
    const test=axis===0?[0,e[2],-e[1]]:axis===1?[-e[2],0,e[0]]:[e[1],-e[0],0];
    if (Math.abs(test[0])+Math.abs(test[1])+Math.abs(test[2])<1e-12) continue;
    const p0=v[0][0]*test[0]+v[0][1]*test[1]+v[0][2]*test[2];
    const p1=v[1][0]*test[0]+v[1][1]*test[1]+v[1][2]*test[2];
    const p2=v[2][0]*test[0]+v[2][1]*test[1]+v[2][2]*test[2];
    const r=half*(Math.abs(test[0])+Math.abs(test[1])+Math.abs(test[2]));
    if (Math.min(p0,p1,p2)>r || Math.max(p0,p1,p2)<-r) { var separated=true; break; }
    separated=false;
  }
  return !separated;
}
function sampleTriangle(a,b,c,pitch,material,out) {
  const minX=Math.floor(Math.min(a.x,b.x,c.x)/pitch), maxX=Math.floor(Math.max(a.x,b.x,c.x)/pitch);
  const minY=Math.floor(Math.min(a.y,b.y,c.y)/pitch), maxY=Math.floor(Math.max(a.y,b.y,c.y)/pitch);
  const minZ=Math.floor(Math.min(a.z,b.z,c.z)/pitch), maxZ=Math.floor(Math.max(a.z,b.z,c.z)/pitch);
  let tests=0;
  for(let z=minZ;z<=maxZ;z++) for(let y=minY;y<=maxY;y++) for(let x=minX;x<=maxX;x++) {
    tests++;
    if(tests>5000000) throw new Error("Triangle voxelization exceeded the 5M candidate-cell safety limit. Increase voxel pitch.");
    if(triangleBoxOverlap(a,b,c,(x+.5)*pitch,(y+.5)*pitch,(z+.5)*pitch,pitch*.5)) {
      const key=x+","+y+","+z;
      if(!out.has(key)) out.set(key,{x,y,z,material});
    }
  }
  return tests;
}
function convertModel() {
  if (!sourceScene || !sourceInfo) return;
  const pitch = Number($("pitch").value), started = performance.now();
  sourceScene.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(sourceScene);
  const occupied = new Map(), materialList = [], materialMap = new Map();\n  let candidateCellTests = 0;
  sourceScene.traverse(mesh => {
    if (!mesh.isMesh) return;
    const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    const position = geometry.attributes.position;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (let i = 0; i < mats.length; i++) {
      const m = mats[i] || new THREE.MeshStandardMaterial({ color: 0xaaaaaa });
      if (!materialMap.has(m)) { materialMap.set(m, materialList.length); materialList.push({ name: m.name || "material-" + materialList.length, color: m.color?.getHex() ?? 0xaaaaaa, roughness: m.roughness ?? 1, metalness: m.metalness ?? 0 }); }
    }
    const groups = geometry.groups.length ? geometry.groups : [{ start: 0, count: position.count, materialIndex: 0 }];
    for (const group of groups) {
      const material = materialMap.get(mats[group.materialIndex] || mats[0]);
      for (let i = group.start; i < group.start + group.count; i += 3) {
        const a = new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
        const b = new THREE.Vector3().fromBufferAttribute(position, i + 1).applyMatrix4(mesh.matrixWorld);
        const c = new THREE.Vector3().fromBufferAttribute(position, i + 2).applyMatrix4(mesh.matrixWorld);
        candidateCellTests += sampleTriangle(a, b, c, pitch, material, occupied);
      }
    }
    if (geometry !== mesh.geometry) geometry.dispose();
  });
  const surfaceCount = occupied.size;
  // Solid fill uses three-axis parity voting. It is intentionally conservative: open/non-manifold
  // meshes may not fill correctly, so the report records the selected mode and source bounds.
  if ($("sampling").value === "solid") {
    const cells = [...occupied.values()], min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const v of cells) for (let axis = 0; axis < 3; axis++) { min[axis] = Math.min(min[axis], v[["x","y","z"][axis]]); max[axis] = Math.max(max[axis], v[["x","y","z"][axis]]); }
    const spans = max.map((v, i) => v - min[i] + 1);
    const cap = 180000;
    if (spans[0] * spans[1] * spans[2] <= cap) {
      const surfaceKeys = new Set(occupied.keys()), sampleColor = cells[0]?.material ?? 0;
      for (let y = min[1]; y <= max[1]; y++) for (let z = min[2]; z <= max[2]; z++) {
        let inside = false;
        for (let x = min[0]; x <= max[0]; x++) {
          const key = x + "," + y + "," + z;
          if (surfaceKeys.has(key)) { inside = !inside; continue; }
          if (inside && !occupied.has(key)) occupied.set(key, { x, y, z, material: sampleColor });
        }
      }
    }
  }
  voxelData = [...occupied.values()];
  const byMaterial = new Map();
  for (const cell of voxelData) { if (!byMaterial.has(cell.material)) byMaterial.set(cell.material, []); byMaterial.get(cell.material).push(cell); }
  voxelGroup.clear();
  const box = new THREE.BoxGeometry(pitch, pitch, pitch), dummy = new THREE.Object3D();
  for (const [materialIndex, cells] of byMaterial) {
    const m = materialList[materialIndex] || materialList[0] || { color: 0xaaaaaa };
    const mat = new THREE.MeshStandardMaterial({ color: m.color, roughness: m.roughness, metalness: m.metalness });
    const instances = new THREE.InstancedMesh(box, mat, cells.length);
    cells.forEach((cell, i) => { dummy.position.set((cell.x + 0.5) * pitch, (cell.y + 0.5) * pitch, (cell.z + 0.5) * pitch); dummy.updateMatrix(); instances.setMatrixAt(i, dummy.matrix); });
    instances.instanceMatrix.needsUpdate = true; voxelGroup.add(instances);
  }
  const elapsed = performance.now() - started;
  conversionStats = { algorithm: "triangle-AABB separating-axis voxelization + optional prototype parity fill",\n    candidate_cell_tests: candidateCellTests, mode: $("sampling").value, pitch_m: pitch, source_meshes: sourceInfo.meshes, source_triangles: sourceInfo.triangles, surface_voxels: surfaceCount, output_voxels: voxelData.length, material_slots: materialList.length, chunks: 1, elapsed_ms: Number(elapsed.toFixed(2)), fill_limit_cells: 180000, bounds: sourceInfo.bounds, warnings: $("sampling").value === "solid" ? ["Parity fill is a prototype; validate closed/manifold geometry before treating interiors as solid."] : ["Surface-only conversion does not create solid interiors."] };
  voxelViewer.frame(voxelGroup);
  $("voxelState").textContent = "Converted · " + voxelData.length.toLocaleString() + " voxels";
  $("voxelStats").textContent = voxelData.length.toLocaleString() + " occupied cells · " + materialList.length + " material groups · " + elapsed.toFixed(1) + " ms";
  $("report").textContent = JSON.stringify({ source: sourceInfo, conversion: conversionStats }, null, 2);
  $("export").disabled = false;
}
function exportBundle() {
  if (!voxelData || !conversionStats) return;
  const bundle = { format: "spc-voxel-asset", schema_version: 1, asset: { id: $("assetId").value.trim() || sourceInfo.id, role: $("role").value, notes: $("notes").value, source: sourceInfo }, conversion: conversionStats, materials: sourceInfo.materials, voxels: voxelData };
  const blob = new Blob([JSON.stringify(bundle)], { type: "application/json" });
  const url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url; a.download = (bundle.asset.id || "spc-voxel-asset") + ".json"; a.click(); URL.revokeObjectURL(url);
}
async function start() {
  initViewers();
  $("sourceState").textContent = "Reading asset manifest…";
  try {
    const response = await fetch(BASE + "assets/copperbluff/asset-manifest.json");
    if (!response.ok) throw new Error("Asset manifest HTTP " + response.status);
    manifest = await response.json();
    ASSETS = Object.fromEntries(manifest.assets.map(asset => {
      const filename = asset.glb.split("/").pop();
      return [asset.name, { url: BASE + "assets/copperbluff/models/" + filename, name: filename, source: manifest.title, license: manifest.license, family: asset.family, description: asset.description, triangles_manifest: asset.triangles }];
    }));
    const select = $("model");
    select.replaceChildren();
    const groups = new Map();
    for (const asset of manifest.assets) {
      if (!groups.has(asset.family)) { const group = document.createElement("optgroup"); group.label = asset.family; groups.set(asset.family, group); select.append(group); }
      const option = document.createElement("option"); option.value = asset.name; option.textContent = asset.name.replace(/^town_/, "").replaceAll("_", " ") + " · " + asset.triangles.toLocaleString() + " tris";
      groups.get(asset.family).append(option);
    }
    $("sourceState").textContent = manifest.asset_count + " repository assets indexed";
  } catch (error) {
    $("sourceState").textContent = "Manifest load failed"; $("sourceStats").textContent = String(error); $("report").textContent = String(error); $("load").disabled = true; return;
  }
  $("load").addEventListener("click", loadAsset);
  $("convert").addEventListener("click", convertModel);
  $("export").addEventListener("click", exportBundle);
  $("model").addEventListener("change", () => { sourceViewer.scene.clear(); sourceViewer.scene.add(new THREE.HemisphereLight(0xd9efff, 0x34404a, 2)); const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(5,8,6); sourceViewer.scene.add(key); voxelGroup.clear(); voxelData = null; $("voxelState").textContent = "Not converted"; $("voxelStats").textContent = "No voxel data."; $("export").disabled = true; });
  $("pitch").addEventListener("input", () => $("pitchValue").value = Number($("pitch").value).toFixed(2) + " m");
  const preferred = ASSETS.town_barrel ? "town_barrel" : Object.keys(ASSETS)[0];
  $("model").value = preferred;
  loadAsset();
}
start();
