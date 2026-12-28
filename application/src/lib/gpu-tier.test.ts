import { describe, expect, it } from 'vitest';
import { classifyGpuRenderer, FrameBudgetGovernor } from './gpu-tier';

describe('classifyGpuRenderer', () => {
  it('blocks software rasterizers', () => {
    expect(
      classifyGpuRenderer('Google SwiftShader', { maxTextureSize: 8192 }).tier
    ).toBe(0);
    expect(
      classifyGpuRenderer('llvmpipe (LLVM 15.0.7, 256 bits)', { maxTextureSize: 8192 }).tier
    ).toBe(0);
    expect(
      classifyGpuRenderer('ANGLE (Microsoft Basic Render Driver)', { maxTextureSize: 8192 }).tier
    ).toBe(0);
  });

  it('blocks low-end mobile/legacy GPUs and small texture limits', () => {
    expect(
      classifyGpuRenderer('Mali-400 MP', { maxTextureSize: 4096 }).tier
    ).toBe(0);
    expect(
      classifyGpuRenderer('Apple M3 Pro', { maxTextureSize: 2048 }).tier
    ).toBe(0);
  });

  it('grants Tier 2 full DPR to Apple Silicon and discrete desktop GPUs', () => {
    const m3 = classifyGpuRenderer('ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Max, Unspecified Version)', {
      maxTextureSize: 16384,
      deviceMemory: 8,
      hardwareConcurrency: 12,
      isCoarsePointer: false,
    });
    expect(m3.tier).toBe(2);
    expect(m3.maxDpr).toBe(2);

    const rtx = classifyGpuRenderer('ANGLE (NVIDIA, NVIDIA GeForce RTX 4080 Direct3D11)', {
      maxTextureSize: 16384,
      deviceMemory: 8,
      hardwareConcurrency: 16,
      isCoarsePointer: false,
    });
    expect(rtx.tier).toBe(2);
    expect(rtx.maxDpr).toBe(2);
  });

  it('gates coarse-pointer mobile devices except modern Apple Silicon', () => {
    const androidMid = classifyGpuRenderer('Adreno (TM) 640', {
      maxTextureSize: 8192,
      hardwareConcurrency: 8,
      isCoarsePointer: true,
    });
    expect(androidMid.tier).toBe(0);

    const iphonePro = classifyGpuRenderer('Apple GPU', {
      maxTextureSize: 8192,
      hardwareConcurrency: 6,
      isCoarsePointer: true,
    });
    expect(iphonePro.tier).toBe(1);
    expect(iphonePro.maxDpr).toBe(1.5);
  });
});

describe('FrameBudgetGovernor', () => {
  it('holds quality when frame times stay within budget', () => {
    const gov = new FrameBudgetGovernor({ windowSize: 10, budgetMs: 24 });
    for (let i = 0; i < 30; i++) {
      expect(gov.recordFrame(16.6)).toBe('hold');
    }
    expect(gov.degradationLevel).toBe(0);
  });

  it('steps down progressively: drop-dpr -> drop-shader -> fallback-static', () => {
    const gov = new FrameBudgetGovernor({ windowSize: 10, budgetMs: 20 });

    let action = 'hold';
    for (let i = 0; i < 10; i++) action = gov.recordFrame(32);
    expect(action).toBe('drop-dpr');
    expect(gov.degradationLevel).toBe(1);

    // Cooldown (20 frames) + next window (10 frames)
    for (let i = 0; i < 30; i++) action = gov.recordFrame(32);
    expect(action).toBe('drop-shader');
    expect(gov.degradationLevel).toBe(2);

    for (let i = 0; i < 30; i++) action = gov.recordFrame(32);
    expect(action).toBe('fallback-static');
    expect(gov.degradationLevel).toBe(3);
  });

  it('ignores huge tab-switch / idle pauses (>120ms)', () => {
    const gov = new FrameBudgetGovernor({ windowSize: 5, budgetMs: 20 });
    for (let i = 0; i < 20; i++) {
      expect(gov.recordFrame(500)).toBe('hold');
    }
    expect(gov.degradationLevel).toBe(0);
  });
});
