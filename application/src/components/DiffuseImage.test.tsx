// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, waitFor, act } from '@testing-library/react';
import DiffuseImage, {
  buildLowResPreviewUrl,
  buildProgressiveStages,
  isOptimizableLocalSrc,
} from './DiffuseImage';

describe('DiffuseImage', () => {
  beforeEach(() => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
      return 1;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('derives a real /_next/image w=48&q=25 preview for local string paths', () => {
    expect(buildLowResPreviewUrl('/images/DSC07673.jpg')).toBe(
      '/_next/image?url=%2Fimages%2FDSC07673.jpg&w=48&q=25'
    );
  });

  it('uses embedded blurDataURL directly for StaticImageData imports', () => {
    const staticImg = {
      src: '/_next/static/media/portrait.jpg',
      width: 1200,
      height: 800,
      blurDataURL: 'data:image/jpeg;base64,/9j/4AAQ',
    };
    expect(buildLowResPreviewUrl(staticImg)).toBe('data:image/jpeg;base64,/9j/4AAQ');
  });

  it('builds a multi-resolution pyramid of real /_next/image rungs and skips non-data blurDataURL', () => {
    const fullStages = buildProgressiveStages('/images/DSC07673.jpg', { sizes: '100vw' });
    expect(fullStages.map((s) => s.key)).toEqual(['w48', 'w128', 'w384']);
    expect(fullStages[0].src).toBe('/_next/image?url=%2Fimages%2FDSC07673.jpg&w=48&q=25');
    expect(fullStages[1].src).toBe('/_next/image?url=%2Fimages%2FDSC07673.jpg&w=128&q=45');
    expect(fullStages[2].src).toBe('/_next/image?url=%2Fimages%2FDSC07673.jpg&w=384&q=60');

    // Dev-mode non-data blurDataURL should NOT be treated as inline
    const devStatic = {
      src: '/_next/static/media/portrait.jpg',
      width: 1200,
      height: 800,
      blurDataURL: '/_next/image?url=%2F_next%2Fstatic%2Fmedia%2Fportrait.jpg&w=8&q=70',
    };
    expect(buildProgressiveStages(devStatic, { sizes: '100vw' }).map((s) => s.key)).toEqual([
      'w48',
      'w128',
      'w384',
    ]);

    // Small 160px icon (320px at 2x) prunes w384
    const smallStages = buildProgressiveStages('/images/icon.png', { sizes: '160px' });
    expect(smallStages.map((s) => s.key)).toEqual(['w48', 'w128']);
  });

  it('skips /_next/image optimizer for external URLs and SVGs', () => {
    expect(isOptimizableLocalSrc('https://example.com/photo.jpg')).toBe(false);
    expect(isOptimizableLocalSrc('/icon.svg')).toBe(false);
    expect(buildLowResPreviewUrl('https://example.com/photo.jpg')).toBeNull();
    expect(buildProgressiveStages('https://example.com/photo.jpg')).toEqual([]);
  });

  it('fetches all resolutions concurrently with zero delay on full-res, interpolates monotonically, then settles', async () => {
    const { container } = render(
      <DiffuseImage
        src="/images/DSC07673.jpg"
        alt="Abay portrait"
        fill
        sizes="800px"
        durationMs={20}
      />
    );

    const root = container.firstElementChild as HTMLElement;
    expect(root.dataset.diffuseStatus).toBe('loading');
    expect(root.dataset.diffuseStage).toBe('-1');

    // All rungs + full-res are mounted immediately at t=0 (zero artificial delay)
    const imgs = container.querySelectorAll('img');
    expect(imgs.length).toBe(4);
    expect(imgs[0].getAttribute('src')).toBe(
      '/_next/image?url=%2Fimages%2FDSC07673.jpg&w=48&q=25'
    );
    expect(imgs[1].getAttribute('src')).toBe(
      '/_next/image?url=%2Fimages%2FDSC07673.jpg&w=128&q=45'
    );
    expect(imgs[2].getAttribute('src')).toBe(
      '/_next/image?url=%2Fimages%2FDSC07673.jpg&w=384&q=60'
    );

    // Stage 0 (w48) arrives
    const stage0 = imgs[0] as HTMLImageElement;
    Object.defineProperty(stage0, 'naturalWidth', { value: 48, configurable: true });
    stage0.decode = vi.fn().mockResolvedValue(undefined);
    await act(async () => {
      fireEvent.load(stage0);
    });
    await waitFor(() => {
      expect(root.dataset.diffuseStage).toBe('0');
    });

    // Stage 1 (w128) arrives
    const stage1 = imgs[1] as HTMLImageElement;
    Object.defineProperty(stage1, 'naturalWidth', { value: 128, configurable: true });
    stage1.decode = vi.fn().mockResolvedValue(undefined);
    await act(async () => {
      fireEvent.load(stage1);
    });
    await waitFor(() => {
      expect(root.dataset.diffuseStage).toBe('1');
    });

    // Full-res arrives (even before w384) -> immediately diffuses -> settles -> unmounts lower layers
    const highResImg = imgs[3] as HTMLImageElement;
    Object.defineProperty(highResImg, 'naturalWidth', { value: 1200, configurable: true });
    highResImg.decode = vi.fn().mockResolvedValue(undefined);
    await act(async () => {
      fireEvent.load(highResImg);
    });

    await waitFor(() => {
      expect(root.dataset.diffuseStatus).toBe('diffusing');
    });

    await waitFor(
      () => {
        expect(root.dataset.diffuseStatus).toBe('settled');
      },
      { timeout: 500 }
    );

    expect(container.querySelectorAll('img').length).toBe(1);
  });
});
