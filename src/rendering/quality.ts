/**
 * Device-aware rendering quality for Space Pimp Commander.
 * Phone-first defaults from the 2026-12-24 Android HIGH campaign:
 * ~60 avg FPS is fine; min FPS ~5 under full FX is not. Cap spikes.
 */

export type QualityTier = "mobile" | "desktop" | "e2e";

export interface RenderQuality {
  tier: QualityTier;
  label: string;
  /** Babylon hardware scaling (>1 = fewer pixels). */
  hardwareScaling: number;
  antialias: boolean;
  preferWebGPU: boolean;
  /** Frontier voxel field. */
  terrainPitch: number;
  terrainExtent: number;
  /** Voxel mountain mesh density multiplier (higher = fewer voxels). */
  mountainStep: number;
  mountainCount: number;
  /** Sphere/cylinder tessellation bias. */
  meshSegmentsScale: number;
  receiveShadows: boolean;
  freezeStaticAfterLoad: boolean;
  fogDensity: number;
  /** Skip heaviest async GLB when true. */
  deferHeavyKits: boolean;
  maxParticleEquivalent: number;
  maxDynamicLights: number;
  volumetricEnabled: boolean;
  deviceMemoryGB: number | null;
  hardwareConcurrency: number;
  webgpu: boolean;
}

function isMobileUa(ua: string): boolean {
  return /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua);
}

export function detectRenderQuality(options?: { e2e?: boolean }): RenderQuality {
  if (options?.e2e) {
    return {
      tier: "e2e",
      label: "E2E / software GL",
      hardwareScaling: 2.5,
      antialias: false,
      preferWebGPU: false,
      terrainPitch: 1,
      terrainExtent: 60,
      mountainStep: 2.5,
      mountainCount: 2,
      meshSegmentsScale: 0.5,
      receiveShadows: false,
      freezeStaticAfterLoad: true,
      fogDensity: 0.0032,
      deferHeavyKits: true,
      maxParticleEquivalent: 0,
      maxDynamicLights: 0,
      volumetricEnabled: false,
      deviceMemoryGB: null,
      hardwareConcurrency: 2,
      webgpu: false,
    };
  }

  const nav = typeof navigator !== "undefined" ? navigator : undefined;
  const ua = nav?.userAgent ?? "";
  const deviceMemoryGB = (nav as Navigator & { deviceMemory?: number })?.deviceMemory ?? null;
  const hardwareConcurrency = nav?.hardwareConcurrency ?? 4;
  const webgpu = Boolean(nav && "gpu" in nav && (nav as Navigator & { gpu?: unknown }).gpu);
  const mobile = isMobileUa(ua) || (deviceMemoryGB !== null && deviceMemoryGB <= 4);

  if (mobile) {
    // Aggressive pixel reduction on low-memory; moderate on mid-tier phones.
    const hardwareScaling =
      deviceMemoryGB !== null && deviceMemoryGB <= 4 ? 1.75 :
      deviceMemoryGB !== null && deviceMemoryGB <= 6 ? 1.5 :
      1.4;

    return {
      tier: "mobile",
      label: "Mobile playable (HIGH baseline, FX capped)",
      hardwareScaling,
      antialias: false,
      preferWebGPU: webgpu,
      terrainPitch: 0.75,
      terrainExtent: 72,
      mountainStep: 1.75,
      mountainCount: 2,
      meshSegmentsScale: 0.65,
      receiveShadows: false,
      freezeStaticAfterLoad: true,
      fogDensity: 0.0028,
      deferHeavyKits: false,
      maxParticleEquivalent: 1200,
      maxDynamicLights: 0,
      volumetricEnabled: false,
      deviceMemoryGB,
      hardwareConcurrency,
      webgpu,
    };
  }

  return {
    tier: "desktop",
    label: "Desktop (fuller detail)",
    hardwareScaling: deviceMemoryGB !== null && deviceMemoryGB <= 8 ? 1.2 : 1.0,
    antialias: false,
    preferWebGPU: webgpu,
    terrainPitch: 0.5,
    terrainExtent: 90,
    mountainStep: 1.25,
    mountainCount: 4,
    meshSegmentsScale: 1,
    receiveShadows: false,
    freezeStaticAfterLoad: true,
    fogDensity: 0.0032,
    deferHeavyKits: false,
    maxParticleEquivalent: 4000,
    maxDynamicLights: 8,
    volumetricEnabled: true,
    deviceMemoryGB,
    hardwareConcurrency,
    webgpu,
  };
}

/** Freeze materials and static world matrices after the scene is built. */
export function freezeStaticScene(scene: {
  materials: Array<{ freeze?: () => void }>;
  meshes: Array<{ name?: string; freezeWorldMatrix?: () => void; isAnInstance?: boolean }>;
}): { materials: number; meshes: number } {
  let materials = 0;
  let meshes = 0;
  for (const material of scene.materials) {
    if (material && typeof material.freeze === "function") {
      material.freeze();
      materials++;
    }
  }
  for (const mesh of scene.meshes) {
    if (!mesh || mesh.isAnInstance) continue;
    const name = mesh.name || "";
    // Keep animated / player-adjacent nodes unfrozen.
    if (/marlow|slug|player|camera|killdozer|host/i.test(name)) continue;
    if (typeof mesh.freezeWorldMatrix === "function") {
      mesh.freezeWorldMatrix();
      meshes++;
    }
  }
  return { materials, meshes };
}
