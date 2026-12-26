// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, waitFor, act } from '@testing-library/react';
import DiffuseImage, {
  buildLowResPreviewUrl,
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

  it('skips /_next/image optimizer for external URLs and SVGs', () => {
    expect(isOptimizableLocalSrc('https://example.com/photo.jpg')).toBe(false);
    expect(isOptimizableLocalSrc('/icon.svg')).toBe(false);
    expect(buildLowResPreviewUrl('https://example.com/photo.jpg')).toBeNull();
  });

  it('starts in loading state with Stage 1 preview, diffuses on real load+decode, then settles', async () => {
    const { container } = render(
      <DiffuseImage
        src="/images/DSC07673.jpg"
        alt="Abay portrait"
        fill
        sizes="400px"
        durationMs={20}
      />
    );

    const root = container.firstElementChild as HTMLElement;
    expect(root.dataset.diffuseStatus).toBe('loading');

    const imgs = container.querySelectorAll('img');
    expect(imgs.length).toBe(2); // Stage 1 preview + Stage 2 high-res
    expect(imgs[0].getAttribute('src')).toBe(
      '/_next/image?url=%2Fimages%2FDSC07673.jpg&w=48&q=25'
    );

    const highResImg = imgs[1] as HTMLImageElement;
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

    // Stage 1 preview unmounts once settled (zero lingering GPU filter)
    expect(container.querySelectorAll('img').length).toBe(1);
  });
});
