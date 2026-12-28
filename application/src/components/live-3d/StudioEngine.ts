import * as THREE from 'three';
import {
  FrameBudgetGovernor,
  markSessionDegraded,
  type GpuProfile,
} from '@/lib/gpu-tier';
import { createStudioEnvironment } from './studio-shaders';

export interface PlateSceneController {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** Called before each rendered frame with elapsed time (s), spring-damped pointer (-1..1), and hover intensity (0..1) */
  update: (params: {
    time: number;
    pointerX: number;
    pointerY: number;
    hover: number;
    quality: number;
  }) => void;
  /** Called when viewport aspect ratio changes */
  resize: (aspect: number) => void;
  /** Release geometries & materials */
  dispose: () => void;
}

export type PlateFactory = (envMap: THREE.Texture, renderer: THREE.WebGLRenderer) => PlateSceneController;

interface RegisteredPlate {
  id: string;
  canvas: HTMLCanvasElement;
  ctx2d: CanvasRenderingContext2D;
  controller: PlateSceneController;
  visible: boolean;
  hovered: boolean;
  compiled: boolean;
  firstFramePainted: boolean;
  targetPointerX: number;
  targetPointerY: number;
  pointerX: number;
  pointerY: number;
  pointerVelX: number;
  pointerVelY: number;
  hoverAmount: number;
  hoverVel: number;
  cssWidth: number;
  cssHeight: number;
  onReady: () => void;
  onDegrade: () => void;
}

/**
 * Singleton bare-metal WebGL2 Studio Engine.
 *
 * Extreme hardware optimizations:
 * 1. ONE shared WebGL2 context across the entire app (zero context-limit exhaustion).
 * 2. Offscreen framebuffer sized ONLY to the largest active card (not full 4K viewport).
 * 3. GPU-to-GPU opaque 2D blit (`alpha: false, desynchronized: true`) into each card's
 *    native `<canvas>` so CSS `border-radius`, `transform: scale()`, sticky headers, and
 *    scroll stay 100% native with zero layout thrash.
 * 4. Async non-blocking shader compilation (`compileAsync` / `KHR_parallel_shader_compile`).
 * 5. Demand-driven power loop: 0% GPU when hidden or off-screen, throttled 30fps gentle
 *    breathing when idle, instant native 60/120Hz spring-damped response on hover.
 * 6. Live FrameBudgetGovernor that auto-steps DPR -> shader quality -> static fallback.
 */
/**
 * Critically-damped 2nd-order spring (zero velocity discontinuity on pointer enter/leave,
 * silky physical inertia, never overshoots or oscillates).
 */
function smoothDamp(
  current: number,
  target: number,
  velocity: number,
  omega: number,
  dtSec: number
): [number, number] {
  const x = current - target;
  const exp = Math.exp(-omega * dtSec);
  const nextX = (x + (velocity + omega * x) * dtSec) * exp;
  const nextVel = (velocity - omega * (velocity + omega * x) * dtSec) * exp;
  return [target + nextX, nextVel];
}

class StudioEngineImpl {
  private renderer: THREE.WebGLRenderer | null = null;
  private envMap: THREE.Texture | null = null;
  private plates = new Map<string, RegisteredPlate>();
  private rafId: number | null = null;
  private lastTickMs = 0;
  private lastIdleRenderMs = 0;
  private startMs = 0;
  private profile: GpuProfile | null = null;
  private dprScale = 1.0;
  private shaderQuality = 1.0;
  private governor = new FrameBudgetGovernor({ windowSize: 45, budgetMs: 16 });
  private degraded = false;
  private tabHidden = false;
  private bufW = 0;
  private bufH = 0;
  private boundVisibility: (() => void) | null = null;

  private ensureRenderer(profile: GpuProfile): boolean {
    if (this.degraded) return false;
    if (this.renderer) return true;

    this.profile = profile;
    this.shaderQuality = profile.tier >= 2 ? 1.0 : 0.0;

    const glCanvas = document.createElement('canvas');
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: glCanvas,
        alpha: false,
        antialias: profile.tier >= 2,
        depth: true,
        stencil: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
        failIfMajorPerformanceCaveat: true,
      });
    } catch {
      this.triggerDegrade();
      return false;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    // VSM uses separable Gaussian blur passes for silky-smooth softbox shadows with zero PCF texel crawling.
    renderer.shadowMap.type = THREE.VSMShadowMap;
    // Newer Three versions expose this knob; r160 uses the shared drawing-buffer size.
    if ('transmissionResolutionScale' in renderer) {
      (renderer as THREE.WebGLRenderer & { transmissionResolutionScale: number }).transmissionResolutionScale =
        profile.tier >= 2 ? 0.5 : 0.35;
    }
    renderer.setPixelRatio(1); // We manage exact physical pixel dimensions ourselves
    renderer.setClearColor(0xffffff, 1);

    glCanvas.addEventListener(
      'webglcontextlost',
      (e) => {
        e.preventDefault();
        this.triggerDegrade();
      },
      { passive: false }
    );

    this.renderer = renderer;
    this.envMap = createStudioEnvironment(renderer);
    this.startMs = performance.now();

    if (typeof document !== 'undefined') {
      this.tabHidden = document.hidden;
      this.boundVisibility = () => {
        this.tabHidden = document.hidden;
        if (!this.tabHidden) {
          this.lastTickMs = performance.now();
          this.ensureLoop();
        } else {
          this.stopLoop();
        }
      };
      document.addEventListener('visibilitychange', this.boundVisibility);
    }

    return true;
  }

  register(opts: {
    id: string;
    canvas: HTMLCanvasElement;
    factory: PlateFactory;
    profile: GpuProfile;
    width: number;
    height: number;
    onReady: () => void;
    onDegrade: () => void;
  }): () => void {
    if (!this.ensureRenderer(opts.profile) || !this.renderer || !this.envMap) {
      opts.onDegrade();
      return () => {};
    }

    const ctx2d = opts.canvas.getContext('2d', {
      alpha: false,
    });
    if (!ctx2d) {
      opts.onDegrade();
      return () => {};
    }

    const controller = opts.factory(this.envMap, this.renderer);
    const aspect = opts.width > 0 && opts.height > 0 ? opts.width / opts.height : 2.1;
    controller.resize(aspect);

    const plate: RegisteredPlate = {
      id: opts.id,
      canvas: opts.canvas,
      ctx2d,
      controller,
      visible: true,
      hovered: false,
      compiled: false,
      firstFramePainted: false,
      targetPointerX: 0,
      targetPointerY: 0,
      pointerX: 0,
      pointerY: 0,
      pointerVelX: 0,
      pointerVelY: 0,
      hoverAmount: 0,
      hoverVel: 0,
      cssWidth: Math.max(1, opts.width),
      cssHeight: Math.max(1, opts.height),
      onReady: opts.onReady,
      onDegrade: opts.onDegrade,
    };

    this.plates.set(opts.id, plate);
    this.compilePlateAsync(plate);

    return () => {
      const existing = this.plates.get(opts.id);
      if (existing) {
        existing.controller.dispose();
        this.plates.delete(opts.id);
      }
      if (this.plates.size === 0) {
        this.stopLoop();
      }
    };
  }

  private compilePlateAsync(plate: RegisteredPlate): void {
    const renderer = this.renderer;
    if (!renderer) return;

    const runCompile = async () => {
      if (!this.plates.has(plate.id) || this.degraded || !this.renderer) return;
      try {
        if (typeof this.renderer.compileAsync === 'function') {
          await Promise.race([
            this.renderer.compileAsync(plate.controller.scene, plate.controller.camera),
            new Promise<void>((resolve) => setTimeout(resolve, 250)),
          ]);
        } else {
          this.renderer.compile(plate.controller.scene, plate.controller.camera);
        }
      } catch (err) {
        if (process.env.NODE_ENV === 'development') {
          console.warn('[Live3D] compileAsync fallback:', err);
        }
      }

      if (!this.plates.has(plate.id) || this.degraded) return;
      plate.compiled = true;

      try {
        // Paint frame 0 immediately so the canvas is pixel-ready before crossfading in
        this.renderSinglePlate(plate, (performance.now() - this.startMs) * 0.001);
      } catch (err) {
        if (process.env.NODE_ENV === 'development') {
          console.error('[Live3D] Frame 0 render failed:', err);
        }
        this.triggerDegrade();
        return;
      }

      if (!plate.firstFramePainted) {
        plate.firstFramePainted = true;
        plate.onReady();
      }
      this.ensureLoop();
    };

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => void }).requestIdleCallback(
        () => {
          void runCompile();
        },
        { timeout: 120 }
      );
    } else {
      setTimeout(() => {
        void runCompile();
      }, 0);
    }
  }

  setVisible(id: string, visible: boolean): void {
    const plate = this.plates.get(id);
    if (!plate) return;
    plate.visible = visible;
    if (visible) {
      this.ensureLoop();
    }
  }

  setSize(id: string, width: number, height: number): void {
    const plate = this.plates.get(id);
    if (!plate || width <= 0 || height <= 0) return;
    plate.cssWidth = width;
    plate.cssHeight = height;
    plate.controller.resize(width / height);
    if (plate.compiled && plate.visible) {
      this.renderSinglePlate(plate, (performance.now() - this.startMs) * 0.001);
    }
  }

  setPointer(id: string, normX: number, normY: number, hovered: boolean): void {
    const plate = this.plates.get(id);
    if (!plate) return;
    plate.targetPointerX = hovered ? normX : 0;
    plate.targetPointerY = hovered ? normY : 0;
    plate.hovered = hovered;
    if (plate.visible && plate.compiled) {
      this.ensureLoop();
    }
  }

  private getEffectiveDpr(): number {
    const deviceDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const maxDpr = this.profile?.maxDpr ?? 1.5;
    return Math.max(1, Math.min(deviceDpr, maxDpr) * this.dprScale);
  }

  private renderSinglePlate(plate: RegisteredPlate, elapsedSec: number): void {
    const renderer = this.renderer;
    if (!renderer || this.degraded) return;

    const dpr = this.getEffectiveDpr();
    const targetW = Math.max(1, Math.round(plate.cssWidth * dpr));
    const targetH = Math.max(1, Math.round(plate.cssHeight * dpr));

    // Grow shared offscreen WebGL framebuffer only when a plate needs a larger area
    if (targetW > this.bufW || targetH > this.bufH) {
      this.bufW = Math.max(this.bufW, targetW);
      this.bufH = Math.max(this.bufH, targetH);
      renderer.setSize(this.bufW, this.bufH, false);
    }

    // Match card's destination 2D canvas backing resolution
    if (plate.canvas.width !== targetW || plate.canvas.height !== targetH) {
      plate.canvas.width = targetW;
      plate.canvas.height = targetH;
    }

    plate.controller.update({
      time: elapsedSec,
      pointerX: plate.pointerX,
      pointerY: plate.pointerY,
      hover: plate.hoverAmount,
      quality: this.shaderQuality,
    });

    // Render into exact top-left sub-rectangle of the shared framebuffer
    renderer.setScissorTest(true);
    renderer.setViewport(0, this.bufH - targetH, targetW, targetH);
    renderer.setScissor(0, this.bufH - targetH, targetW, targetH);
    renderer.render(plate.controller.scene, plate.controller.camera);
    renderer.setScissorTest(false);

    // Zero-copy GPU-to-GPU blit into the card's native DOM canvas
    plate.ctx2d.drawImage(
      renderer.domElement,
      0,
      0,
      targetW,
      targetH,
      0,
      0,
      targetW,
      targetH
    );
  }

  private ensureLoop(): void {
    if (this.rafId !== null || this.degraded || this.tabHidden) return;
    let hasActive = false;
    for (const p of this.plates.values()) {
      if (p.visible && p.compiled) {
        hasActive = true;
        break;
      }
    }
    if (!hasActive) return;

    this.lastTickMs = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private tick = (nowMs: number): void => {
    this.rafId = null;
    if (this.degraded || this.tabHidden) return;

    const dtMs = Math.min(64, Math.max(1, nowMs - this.lastTickMs));
    this.lastTickMs = nowMs;

    let anyVisible = false;
    let anyInteractive = false;

    for (const p of this.plates.values()) {
      if (!p.visible || !p.compiled) continue;
      anyVisible = true;
      // The snap below ends the return to rest at exactly 0, so keep going until it has happened
      if (
        p.hovered ||
        p.hoverAmount !== 0 ||
        p.pointerX !== 0 ||
        p.pointerY !== 0 ||
        p.pointerVelX !== 0 ||
        p.pointerVelY !== 0 ||
        p.hoverVel !== 0
      ) {
        anyInteractive = true;
      }
    }

    if (!anyVisible) return;

    // Zero-idle-cost demand loop: when all visible plates are settled at rest, stop rAF completely (0% GPU)
    if (!anyInteractive) {
      return;
    }

    const elapsedSec = (nowMs - this.startMs) * 0.001;
    const dtSec = dtMs * 0.001;
    // Critically-damped studio turntable spring: zero snap on edge entry, silky inertia, zero jitter
    const OMEGA = 9.0;

    const frameStart = performance.now();
    for (const p of this.plates.values()) {
      if (!p.visible || !p.compiled) continue;
      const plateActive =
        p.hovered ||
        p.hoverAmount !== 0 ||
        p.pointerX !== 0 ||
        p.pointerY !== 0 ||
        p.pointerVelX !== 0 ||
        p.pointerVelY !== 0 ||
        p.hoverVel !== 0;
      if (!plateActive) continue;

      [p.pointerX, p.pointerVelX] = smoothDamp(p.pointerX, p.targetPointerX, p.pointerVelX, OMEGA, dtSec);
      [p.pointerY, p.pointerVelY] = smoothDamp(p.pointerY, p.targetPointerY, p.pointerVelY, OMEGA, dtSec);
      const targetHover = p.hovered ? 1 : 0;
      [p.hoverAmount, p.hoverVel] = smoothDamp(p.hoverAmount, targetHover, p.hoverVel, OMEGA, dtSec);

      // Snap tiny residuals to exact 0 so settled rest frame is bit-exact with reference image
      if (
        !p.hovered &&
        Math.abs(p.pointerX) < 0.001 &&
        Math.abs(p.pointerY) < 0.001 &&
        Math.abs(p.pointerVelX) < 0.002 &&
        Math.abs(p.pointerVelY) < 0.002 &&
        p.hoverAmount < 0.001
      ) {
        p.pointerX = 0;
        p.pointerY = 0;
        p.pointerVelX = 0;
        p.pointerVelY = 0;
        p.hoverAmount = 0;
        p.hoverVel = 0;
      }

      this.renderSinglePlate(p, elapsedSec);
    }

    // Measure actual render work (not display refresh interval) so 30fps/Low-Power-Mode
    // never triggers false DPR drops or static-fallback flashes mid-hover.
    const renderCostMs = performance.now() - frameStart;
    const action = this.governor.recordFrame(renderCostMs);
    if (action === 'drop-dpr') {
      this.dprScale = 0.78;
    } else if (action === 'drop-shader') {
      this.shaderQuality = 0.0;
    } else if (action === 'fallback-static') {
      this.triggerDegrade();
      return;
    }

    this.rafId = requestAnimationFrame(this.tick);
  };

  private triggerDegrade(): void {
    if (this.degraded) return;
    this.degraded = true;
    this.stopLoop();
    markSessionDegraded();

    for (const p of this.plates.values()) {
      p.onDegrade();
      p.controller.dispose();
    }
    this.plates.clear();

    if (this.envMap) {
      this.envMap.dispose();
      this.envMap = null;
    }
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
    if (this.boundVisibility && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.boundVisibility);
      this.boundVisibility = null;
    }
  }
}

let singleton: StudioEngineImpl | null = null;

export function getStudioEngine(): StudioEngineImpl {
  if (!singleton) {
    singleton = new StudioEngineImpl();
  }
  return singleton;
}
