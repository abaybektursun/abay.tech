/**
 * Hardware capability detection & adaptive frame-time governor for live 3D plates.
 *
 * Runs synchronously in <1ms with zero Three.js imports so low-end, mobile,
 * reduced-motion, or software-rasterized browsers never download a single byte
 * of the 3D bundle.
 */

export type GpuTier = 0 | 1 | 2;

export interface GpuProfile {
  /** 0 = disabled (static image only), 1 = medium (capped DPR, fast shaders), 2 = high (full optical quality) */
  tier: GpuTier;
  reason: string;
  renderer: string;
  maxDpr: number;
  maxTextureSize: number;
  supportsParallelCompile: boolean;
  supportsTimerQuery: boolean;
}

const SESSION_KEY = 'abay:live3d:gpu-profile:v1';
const DEGRADED_KEY = 'abay:live3d:degraded:v1';

const SOFTWARE_RENDERER_RE =
  /swiftshader|llvmpipe|softpipe|software|basic render driver|mesa offscreen|subzero|lavapipe/i;

const HIGH_END_GPU_RE =
  /apple\s*m\d|apple\s*gpu|nvidia|geforce|rtx|gtx|quadro|radeon\s*(rx|pro|vii|vega)|amd\s*radeon|intel.*(arc|iris\s*xe)/i;

const LOW_END_GPU_RE =
  /mali-4|mali-t|adreno\s*[2345]\d\d|powervr|intel\s*hd\s*graphics\s*[2345]\d\d|intel\s*gma|vivante|videocore/i;

interface NavigatorWithExtras extends Navigator {
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
    effectiveType?: string;
  };
  getBattery?: () => Promise<{ charging: boolean; level: number }>;
}

let cachedProfile: GpuProfile | null = null;

function makeDisabled(reason: string, renderer = 'none'): GpuProfile {
  return {
    tier: 0,
    reason,
    renderer,
    maxDpr: 1,
    maxTextureSize: 0,
    supportsParallelCompile: false,
    supportsTimerQuery: false,
  };
}

/**
 * Pure classification helper (unit-testable without a real WebGL context).
 */
export function classifyGpuRenderer(
  rendererString: string,
  opts: {
    maxTextureSize: number;
    deviceMemory?: number;
    hardwareConcurrency?: number;
    isCoarsePointer?: boolean;
  }
): { tier: GpuTier; maxDpr: number; reason: string } {
  const r = rendererString.trim();

  if (!r || SOFTWARE_RENDERER_RE.test(r)) {
    return { tier: 0, maxDpr: 1, reason: `software-or-unknown:${r || 'empty'}` };
  }

  if (LOW_END_GPU_RE.test(r) || opts.maxTextureSize < 4096) {
    return { tier: 0, maxDpr: 1, reason: `low-end-gpu:${r}` };
  }

  // Coarse pointer (phones/tablets): only allow Apple GPU (modern iPhone/iPad) at Tier 1
  if (opts.isCoarsePointer) {
    if (/apple\s*(gpu|m\d)/i.test(r) && (opts.hardwareConcurrency ?? 4) >= 6) {
      return { tier: 1, maxDpr: 1.5, reason: `mobile-apple-silicon:${r}` };
    }
    return { tier: 0, maxDpr: 1, reason: `mobile-gated:${r}` };
  }

  if (HIGH_END_GPU_RE.test(r)) {
    const highMem = (opts.deviceMemory ?? 8) >= 8;
    const highCores = (opts.hardwareConcurrency ?? 8) >= 6;
    if (highMem && highCores) {
      return { tier: 2, maxDpr: 2, reason: `high-end:${r}` };
    }
    return { tier: 2, maxDpr: 1.5, reason: `high-end-capped:${r}` };
  }

  // Modern desktop integrated GPU (e.g. Intel UHD / Iris / ANGLE Metal generic)
  if ((opts.hardwareConcurrency ?? 4) >= 4 && (opts.deviceMemory ?? 4) >= 4) {
    return { tier: 1, maxDpr: 1.35, reason: `mid-desktop:${r}` };
  }

  return { tier: 0, maxDpr: 1, reason: `insufficient-specs:${r}` };
}

/**
 * Probes WebGL2 + hardware hints once per session and caches the verdict.
 */
export function detectGpuProfile(): GpuProfile {
  if (cachedProfile) return cachedProfile;
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return makeDisabled('ssr');
  }

  // Respect runtime degradation from earlier in this session
  try {
    if (window.sessionStorage.getItem(DEGRADED_KEY) === '1') {
      cachedProfile = makeDisabled('session-degraded');
      return cachedProfile;
    }
  } catch {
    // Ignore private-mode storage errors
  }

  // Hard bail-out: user prefers reduced motion
  if (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    cachedProfile = makeDisabled('prefers-reduced-motion');
    return cachedProfile;
  }

  const nav = navigator as NavigatorWithExtras;

  // Hard bail-out: data saver or 2G connection
  if (
    nav.connection?.saveData ||
    nav.connection?.effectiveType === 'slow-2g' ||
    nav.connection?.effectiveType === '2g'
  ) {
    cachedProfile = makeDisabled('save-data-or-slow-network');
    return cachedProfile;
  }

  // Hard bail-out: very low RAM / CPU
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 4) {
    cachedProfile = makeDisabled(`low-memory:${nav.deviceMemory}GB`);
    return cachedProfile;
  }
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency < 4) {
    cachedProfile = makeDisabled(`low-cores:${nav.hardwareConcurrency}`);
    return cachedProfile;
  }

  // Check sessionStorage cache to avoid creating even a 1x1 probe context on repeat visits
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as GpuProfile;
      if (parsed && typeof parsed.tier === 'number') {
        cachedProfile = parsed;
        return cachedProfile;
      }
    }
  } catch {
    // Ignore storage parse failures
  }

  // Probe a throwaway 1x1 WebGL2 context and immediately release it
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;

  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: true,
    });
  } catch {
    gl = null;
  }

  if (!gl) {
    cachedProfile = makeDisabled('no-webgl2-or-perf-caveat');
    return cachedProfile;
  }

  let renderer = '';
  try {
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugInfo) {
      renderer = String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) ?? '');
    }
    if (!renderer) {
      renderer = String(gl.getParameter(gl.RENDERER) ?? '');
    }
  } catch {
    renderer = '';
  }

  const maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE) ?? 0);
  const supportsParallelCompile = Boolean(gl.getExtension('KHR_parallel_shader_compile'));
  const supportsTimerQuery = Boolean(gl.getExtension('EXT_disjoint_timer_query_webgl2'));

  // Immediately release the probe context so it never counts against browser context limits
  const loseCtx = gl.getExtension('WEBGL_lose_context');
  if (loseCtx) {
    loseCtx.loseContext();
  }

  const isCoarsePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;

  const classified = classifyGpuRenderer(renderer, {
    maxTextureSize,
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
    isCoarsePointer,
  });

  cachedProfile = {
    tier: classified.tier,
    reason: classified.reason,
    renderer,
    maxDpr: classified.maxDpr,
    maxTextureSize,
    supportsParallelCompile,
    supportsTimerQuery,
  };

  try {
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(cachedProfile));
  } catch {
    // Ignore storage quota errors
  }

  return cachedProfile;
}

/**
 * Async battery check — if unplugged and below 20%, degrade gracefully.
 */
export async function isBatteryHealthy(): Promise<boolean> {
  if (typeof navigator === 'undefined') return true;
  const nav = navigator as NavigatorWithExtras;
  if (typeof nav.getBattery !== 'function') return true;
  try {
    const battery = await nav.getBattery();
    if (!battery.charging && battery.level < 0.2) {
      return false;
    }
    return true;
  } catch {
    return true;
  }
}

/**
 * Permanently degrades live 3D for the remainder of the session (e.g. on context loss
 * or persistent frame drops).
 */
export function markSessionDegraded(): void {
  cachedProfile = makeDisabled('runtime-degraded');
  try {
    window.sessionStorage.setItem(DEGRADED_KEY, '1');
  } catch {
    // Ignore
  }
}

export function resetGpuProfileCacheForTests(): void {
  cachedProfile = null;
}

export type QualityAction = 'hold' | 'drop-dpr' | 'drop-shader' | 'fallback-static';

/**
 * Rolling frame-time governor. Tracks recent frame durations (excluding idle gaps)
 * and steps quality down progressively before ever allowing visible jank.
 */
export class FrameBudgetGovernor {
  private readonly samples: number[] = [];
  private readonly windowSize: number;
  private readonly budgetMs: number;
  private level: 0 | 1 | 2 | 3 = 0; // 0=full, 1=reduced-dpr, 2=fast-shader, 3=fallback
  private cooldownFrames = 0;

  constructor(opts?: { windowSize?: number; budgetMs?: number }) {
    this.windowSize = opts?.windowSize ?? 40;
    this.budgetMs = opts?.budgetMs ?? 24; // ~42fps floor for smooth 60/120Hz panels
  }

  get degradationLevel(): 0 | 1 | 2 | 3 {
    return this.level;
  }

  recordFrame(deltaMs: number): QualityAction {
    // Ignore huge deltas caused by tab switching or demand-loop pauses
    if (deltaMs <= 0 || deltaMs > 120) return 'hold';

    if (this.cooldownFrames > 0) {
      this.cooldownFrames--;
      return 'hold';
    }

    this.samples.push(deltaMs);
    if (this.samples.length < this.windowSize) {
      return 'hold';
    }

    // Compute p90 frame time
    const sorted = this.samples.slice().sort((a, b) => a - b);
    const p90 = sorted[Math.floor(sorted.length * 0.9)];
    this.samples.length = 0;

    if (p90 > this.budgetMs) {
      this.cooldownFrames = 20;
      if (this.level === 0) {
        this.level = 1;
        return 'drop-dpr';
      }
      if (this.level === 1) {
        this.level = 2;
        return 'drop-shader';
      }
      this.level = 3;
      return 'fallback-static';
    }

    return 'hold';
  }
}
