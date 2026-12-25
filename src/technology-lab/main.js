import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { voxelizeMesh } from "@margoengine/voxel-edit/voxelize";
import "./lab.css";

const BASE = import.meta.env.BASE_URL;
let ASSETS = {};
let manifest = null;
const $ = id => document.getElementById(id);
const loader = new GLTFLoader();
let sourceScene = null, sourceInfo = null, voxelData = null;
let sourceViewer = null, voxelViewer = null, voxelGroup = null;
let conversionStats = null, outputMaterials = [];
const visualSettings = { resolution: 1, exposure: 1, background: "#101b23", wireframe: false };

function makeViewer(host) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101b23);
  scene.add(new THREE.HemisphereLight(0xd9efff, 0x34404a, 2.0));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(5, 8, 6); scene.add(key);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.01, 10000);
  camera.position.set(5, 4, 6);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min((window.devicePixelRatio || 1) * visualSettings.resolution, 3));
  renderer.toneMappingExposure = visualSettings.exposure;
  scene.background.set(visualSettings.background);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.replaceChildren(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.07;
  const resize = () => { const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight); camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setPixelRatio(Math.min((window.devicePixelRatio || 1) * visualSettings.resolution, 3)); renderer.setSize(w, h, false); };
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
function applyVisualSettings() {
  for (const viewer of [sourceViewer, voxelViewer]) {
    if (!viewer) continue;
    viewer.renderer.setPixelRatio(Math.min((window.devicePixelRatio || 1) * visualSettings.resolution, 3));
    viewer.renderer.toneMappingExposure = visualSettings.exposure;
    viewer.scene.background.set(visualSettings.background);
    viewer.renderer.setSize(viewer.renderer.domElement.parentElement.clientWidth, viewer.renderer.domElement.parentElement.clientHeight, false);
  }
  for (const child of voxelGroup?.children || []) if (child.material) child.material.wireframe = visualSettings.wireframe;
}
function clearVoxelGroup() {
  for (const child of [...voxelGroup.children]) {
    child.geometry?.dispose();
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    for (const material of materials) material?.dispose();
  }
  voxelGroup.clear();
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
function disposeSource(root) {
  if (!root) return;
  const textures = new Set();
  root.traverse(node => {
    if (!node.isMesh) return;
    node.geometry?.dispose();
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of materials) {
      if (!material) continue;
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
      material.dispose();
    }
  });
  for (const texture of textures) texture.dispose();
}
function resetSourceViewer() {
  sourceViewer.scene.clear();
  sourceViewer.scene.add(new THREE.HemisphereLight(0xd9efff, 0x34404a, 2));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(5, 8, 6); sourceViewer.scene.add(key);
}
function loadAsset() {
  const asset = ASSETS[$("model").value];
  if (!asset) return;
  $("sourceState").textContent = "Loading…"; $("load").disabled = true; $("convert").disabled = true; $("export").disabled = true;
  $("sourceStats").textContent = "Fetching and parsing GLB…";
  resetSourceViewer();
  disposeSource(sourceScene);
  sourceScene = null; sourceInfo = null;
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
function texturePixels(texture, cache) {
  if (!texture) return null;
  if (cache.has(texture)) return cache.get(texture);
  const image = texture.image || texture.source?.data;
  if (!image) { cache.set(texture, null); return null; }
  texture.updateMatrix();
  try {
    if (image.data && image.width && image.height) {
      const result = { width: image.width, height: image.height, data: image.data };
      cache.set(texture, result); return result;
    }
    const canvas = document.createElement("canvas");
    canvas.width = image.width || image.videoWidth || 0;
    canvas.height = image.height || image.videoHeight || 0;
    if (!canvas.width || !canvas.height) { cache.set(texture, null); return null; }
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const result = { width: canvas.width, height: canvas.height, data: context.getImageData(0, 0, canvas.width, canvas.height).data };
    cache.set(texture, result); return result;
  } catch {
    cache.set(texture, null); return null;
  }
}
function vertexColor(mesh, geometry, index, material, cache) {
  const base = material?.color?.clone() || new THREE.Color(1, 1, 1);
  if (material?.color) base.convertLinearToSRGB();
  const colors = geometry.attributes.color;
  if (colors) base.multiply(new THREE.Color().fromBufferAttribute(colors, index));
  const uvAttr = geometry.attributes.uv;
  const tex = material?.map;
  const pixels = tex && uvAttr ? texturePixels(tex, cache) : null;
  if (pixels) {
    const uv = new THREE.Vector2().fromBufferAttribute(uvAttr, index);
    tex.transformUv(uv);
    const x = Math.max(0, Math.min(pixels.width - 1, Math.floor(uv.x * pixels.width)));
    const y = Math.max(0, Math.min(pixels.height - 1, Math.floor(uv.y * pixels.height)));
    const p = (y * pixels.width + x) * 4;
    base.multiply(new THREE.Color(pixels.data[p] / 255, pixels.data[p + 1] / 255, pixels.data[p + 2] / 255));
  }
  return { rgba: [base.r, base.g, base.b, 1], source: pixels ? "texture" : colors ? "vertex_color" : "material_color" };
}
function collectVoxelInput(root) {
  root.updateMatrixWorld(true);
  const positions = [], colors = [], indices = [], textureCache = new Map();
  const colorSources = { texture_vertices: 0, vertex_color_vertices: 0, material_color_vertices: 0 };
  const point = new THREE.Vector3();
  root.traverse(mesh => {
    if (!mesh.isMesh || !mesh.geometry?.attributes?.position) return;
    const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    const position = geometry.attributes.position;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const groups = geometry.groups.length ? geometry.groups : [{ start: 0, count: position.count, materialIndex: 0 }];
    for (const group of groups) {
      const material = materials[group.materialIndex] || materials[0];
      const end = Math.min(position.count, group.start + group.count);
      for (let i = group.start; i + 2 < end; i += 3) {
        for (let j = 0; j < 3; j++) {
          const sourceIndex = i + j;
          point.fromBufferAttribute(position, sourceIndex).applyMatrix4(mesh.matrixWorld);
          positions.push(point.x, point.y, point.z);
          const baked = vertexColor(mesh, geometry, sourceIndex, material, textureCache);
          colors.push(...baked.rgba);
          colorSources[baked.source + "_vertices"]++;
          indices.push(indices.length);
        }
      }
    }
    if (geometry !== mesh.geometry) geometry.dispose();
  });
  if (!positions.length) throw new Error("The selected GLB contains no triangle geometry.");
  return {
    positions: new Float32Array(positions),
    indices: new Uint32Array(indices),
    colors: new Uint8Array(colors.map(value => Math.max(0, Math.min(255, Math.round(value * 255))))),
    colorSources
  };
}
function paletteRGBA(palette, index) {
  if (ArrayBuffer.isView(palette)) {
    const stride = palette.length % 4 === 0 ? 4 : 3;
    const p = index * stride;
    if (p + 2 < palette.length) return [palette[p] / 255, palette[p + 1] / 255, palette[p + 2] / 255];
  }
  const entry = palette?.[index];
  if (Array.isArray(entry) || ArrayBuffer.isView(entry)) return [entry[0], entry[1], entry[2]].map(v => v > 1 ? v / 255 : v);
  if (entry && typeof entry === "object") return [entry.r ?? 1, entry.g ?? 1, entry.b ?? 1].map(v => v > 1 ? v / 255 : v);
  if (Array.isArray(palette) && typeof palette[index] === "number") {
    const stride = palette.length % 4 === 0 ? 4 : 3, p = index * stride;
    return [palette[p] / 255, palette[p + 1] / 255, palette[p + 2] / 255];
  }
  return [1, 1, 1];
}
function renderVoxelGrid(result) {
  const { grid, palette, origin, voxelSize } = result;
  const [sx, sy, sz] = grid.size;
  const pitch = Array.isArray(voxelSize) ? voxelSize : [voxelSize, voxelSize, voxelSize];
  const base = origin ? Array.from(origin) : [0, 0, 0];
  const byMaterial = new Map();
  voxelData = [];
  for (let y = 0; y < sy; y++) for (let z = 0; z < sz; z++) for (let x = 0; x < sx; x++) {
    const paletteIndex = grid.voxels[x + sx * (z + sz * y)];
    if (!paletteIndex) continue;
    const cell = { x, y, z, material: paletteIndex };
    voxelData.push(cell);
    if (!byMaterial.has(paletteIndex)) byMaterial.set(paletteIndex, []);
    byMaterial.get(paletteIndex).push(cell);
  }
  clearVoxelGroup();
  outputMaterials = [];
  const box = new THREE.BoxGeometry(pitch[0], pitch[1], pitch[2]), dummy = new THREE.Object3D();
  for (const [paletteIndex, cells] of byMaterial) {
    const rgb = paletteRGBA(palette, paletteIndex);
    const color = new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2], THREE.SRGBColorSpace);
    outputMaterials.push({ index: paletteIndex, name: "palette-" + paletteIndex, color: color.getHex(), roughness: 0.9, metalness: 0 });
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0 });
    const instances = new THREE.InstancedMesh(box, material, cells.length);
    cells.forEach((cell, i) => {
      dummy.position.set(base[0] + (cell.x + 0.5) * pitch[0], base[1] + (cell.y + 0.5) * pitch[1], base[2] + (cell.z + 0.5) * pitch[2]);
      dummy.updateMatrix(); instances.setMatrixAt(i, dummy.matrix);
    });
    instances.instanceMatrix.needsUpdate = true; material.wireframe = visualSettings.wireframe; voxelGroup.add(instances);
  }
  return { cells: voxelData.length, materialSlots: byMaterial.size, dimensions: grid.size, pitch, origin: base };
}
function sampleTriangle(a, b, c, pitch, material, out) {
  const ab = b.clone().sub(a), ac = c.clone().sub(a);
  const longest = Math.max(ab.length(), ac.length(), c.distanceTo(b));
  const steps = Math.max(1, Math.ceil(longest / (pitch * 0.45)));
  const p = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) for (let j = 0; j <= steps - i; j++) {
    const u = i / steps, v = j / steps;
    p.copy(a).addScaledVector(ab, u).addScaledVector(ac, v);
    const x = Math.floor(p.x / pitch), y = Math.floor(p.y / pitch), z = Math.floor(p.z / pitch);
    const key = x + "," + y + "," + z;
    if (!out.has(key)) out.set(key, { x, y, z, material });
  }
}
function convertBaselineModel() {
  if (!sourceScene || !sourceInfo) return;
  const pitch = Number($("pitch").value), started = performance.now();
  sourceScene.updateMatrixWorld(true);
  const occupied = new Map(), materialList = [], materialMap = new Map();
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
        sampleTriangle(a, b, c, pitch, material, occupied);
      }
    }
    if (geometry !== mesh.geometry) geometry.dispose();
  });
  const surfaceCount = occupied.size;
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
  outputMaterials = materialList.map((m, index) => ({ index, name: m.name, color: m.color, roughness: m.roughness, metalness: m.metalness }));
  const byMaterial = new Map();
  for (const cell of voxelData) { if (!byMaterial.has(cell.material)) byMaterial.set(cell.material, []); byMaterial.get(cell.material).push(cell); }
  clearVoxelGroup();
  const box = new THREE.BoxGeometry(pitch, pitch, pitch), dummy = new THREE.Object3D();
  for (const [materialIndex, cells] of byMaterial) {
    const m = materialList[materialIndex] || materialList[0] || { color: 0xaaaaaa };
    const mat = new THREE.MeshStandardMaterial({ color: m.color, roughness: m.roughness, metalness: m.metalness });
    const instances = new THREE.InstancedMesh(box, mat, cells.length);
    cells.forEach((cell, i) => { dummy.position.set((cell.x + 0.5) * pitch, (cell.y + 0.5) * pitch, (cell.z + 0.5) * pitch); dummy.updateMatrix(); instances.setMatrixAt(i, dummy.matrix); });
    instances.instanceMatrix.needsUpdate = true; mat.wireframe = visualSettings.wireframe; voxelGroup.add(instances);
  }
  const elapsed = performance.now() - started;
  conversionStats = { algorithm: "SPC baseline triangle surface sampling + experimental parity fill", mode: $("sampling").value, pitch_m: pitch, source_meshes: sourceInfo.meshes, source_triangles: sourceInfo.triangles, surface_voxels: surfaceCount, output_voxels: voxelData.length, material_slots: materialList.length, chunks: 1, elapsed_ms: Number(elapsed.toFixed(2)), fill_limit_cells: 180000, bounds: sourceInfo.bounds, warnings: ["Baseline only: approximate surface sampling and unverified parity fill."] };
  voxelViewer.frame(voxelGroup);
  $("voxelState").textContent = "Baseline converted · " + voxelData.length.toLocaleString() + " voxels";
  $("voxelStats").textContent = voxelData.length.toLocaleString() + " occupied cells · " + materialList.length + " material groups · " + elapsed.toFixed(1) + " ms";
  $("report").textContent = JSON.stringify({ source: sourceInfo, conversion: conversionStats }, null, 2);
  $("export").disabled = false;
}
async function convertMargoModel() {
  if (!sourceScene || !sourceInfo) return;
  const started = performance.now();
  $("voxelState").textContent = "Margo voxelizing…";
  $("voxelStats").textContent = "Building world-space triangle and baked vertex-colour buffers…";
  const input = collectVoxelInput(sourceScene);
  const result = await voxelizeMesh(input.positions, input.indices, {
    voxelSize: Number($("pitch").value),
    fill: $("sampling").value,
    colors: { vertex: input.colors },
    paletteSize: 255,
    maxCells: 4_000_000
  });
  const rendered = renderVoxelGrid(result);
  const elapsed = performance.now() - started;
  const openRows = result.openRows ?? null;
  conversionStats = {
    algorithm: "@margoengine/voxel-edit/voxelizeMesh",
    mode: $("sampling").value,
    pitch_m: result.voxelSize,
    grid_size: result.grid.size,
    origin: result.origin,
    source_meshes: sourceInfo.meshes,
    source_triangles: sourceInfo.triangles,
    output_voxels: rendered.cells,
    material_slots: rendered.materialSlots,
    palette_bytes: result.palette?.length ?? null,
    open_rows: openRows,
    elapsed_ms: Number(elapsed.toFixed(2)),
    source_bounds: sourceInfo.bounds,
    color_sources: input.colorSources,
    texture_sampled_vertices: input.colorSources.texture_vertices,
    palette_color_count: outputMaterials.length,
    palette_preview: outputMaterials.slice(0, 16).map(material => ({ index: material.index, name: material.name, color: "#" + material.color.toString(16).padStart(6, "0") })),
    warnings: $("sampling").value === "solid" && openRows ? ["The source has open X scan rows; solid mode may contain cavities or leaks."] : []
  };
  voxelViewer.frame(voxelGroup);
  $("voxelState").textContent = "Margo converted · " + rendered.cells.toLocaleString() + " voxels";
  $("voxelStats").textContent = rendered.cells.toLocaleString() + " occupied cells · " + rendered.materialSlots + " palette colours · " + elapsed.toFixed(1) + " ms";
  $("report").textContent = JSON.stringify({ source: sourceInfo, conversion: conversionStats }, null, 2);
  $("export").disabled = false;
}
async function convertModel() {
  if (!sourceScene || !sourceInfo) return;
  $("convert").disabled = true;
  try {
    if ($("algorithm").value === "baseline") convertBaselineModel();
    else await convertMargoModel();
  } catch (error) {
    $("voxelState").textContent = "Conversion failed";
    $("voxelStats").textContent = error?.message || String(error);
    $("report").textContent = JSON.stringify({ source: sourceInfo, error: error?.stack || String(error) }, null, 2);
    $("export").disabled = true;
  } finally {
    $("convert").disabled = false;
  }
}
function exportBundle() {
  if (!voxelData || !conversionStats) return;
  const bundle = { format: "spc-voxel-asset", schema_version: 1, asset: { id: $("assetId").value.trim() || sourceInfo.id, role: $("role").value, notes: $("notes").value, source: sourceInfo }, conversion: conversionStats, materials: outputMaterials, voxels: voxelData };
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
  $("model").addEventListener("change", () => { resetSourceViewer(); clearVoxelGroup(); voxelData = null; conversionStats = null; outputMaterials = []; $("voxelState").textContent = "Not converted"; $("voxelStats").textContent = "No voxel data."; $("export").disabled = true; });
  $("pitch").addEventListener("input", () => $("pitchValue").value = Number($("pitch").value).toFixed(2) + " m");
  $("resolution").addEventListener("input", () => { visualSettings.resolution = Number($("resolution").value); $("resolutionValue").value = visualSettings.resolution.toFixed(2) + "× device scale"; applyVisualSettings(); });
  $("exposure").addEventListener("input", () => { visualSettings.exposure = Number($("exposure").value); $("exposureValue").value = visualSettings.exposure.toFixed(2); applyVisualSettings(); });
  $("background").addEventListener("change", () => { visualSettings.background = $("background").value; applyVisualSettings(); });
  $("voxelWireframe").addEventListener("change", () => { visualSettings.wireframe = $("voxelWireframe").checked; applyVisualSettings(); });
  const preferred = ASSETS.town_barrel ? "town_barrel" : Object.keys(ASSETS)[0];
  $("model").value = preferred;
  loadAsset();
}
start();
