'use client';

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { getImageProps, type StaticImageData } from 'next/image';
import { preload } from 'react-dom';
import { cn } from '@/lib/utils';

type StaticImport = StaticImageData | { default: StaticImageData };
type DiffuseStatus = 'loading' | 'diffusing' | 'settled' | 'error';

export interface DiffuseImageProps {
  src: StaticImport | string;
  alt: string;
  /** Optional explicit low-resolution preview URL. Defaults to embedded blurDataURL or /_next/image?w=48&q=25. */
  lowResSrc?: string;
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  quality?: number;
  priority?: boolean;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low' | 'auto';
  unoptimized?: boolean;
  /** Outer clipping container classes (size/radius/aspect). */
  className?: string;
  /** Inner high-res <img> classes (e.g. object-cover, group-hover:scale-[1.03]). */
  imgClassName?: string;
  objectFit?: CSSProperties['objectFit'];
  objectPosition?: CSSProperties['objectPosition'];
  /** Base stone tone shown before Stage 1 arrives. Pass null for transparent PNGs. */
  placeholderBg?: string | null;
  /** Organic optical diffusion duration in ms once the real high-res image is decoded. */
  durationMs?: number;
  onLoad?: () => void;
  onError?: () => void;
}

const LOW_RES_WIDTH = 48;
const LOW_RES_QUALITY = 25;
const DIFFUSE_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const DEFAULT_PLACEHOLDER_BG = '#F7F7F5';

function unwrapStaticImport(src: StaticImport | string): {
  rawSrc: string;
  blurDataURL?: string;
  intrinsicWidth?: number;
  intrinsicHeight?: number;
} {
  if (typeof src === 'string') {
    return { rawSrc: src };
  }
  const data = 'default' in src ? src.default : src;
  return {
    rawSrc: data.src,
    blurDataURL: data.blurDataURL,
    intrinsicWidth: data.width,
    intrinsicHeight: data.height,
  };
}

export function isOptimizableLocalSrc(rawSrc: string, unoptimized?: boolean): boolean {
  if (unoptimized || !rawSrc) return false;
  if (rawSrc.startsWith('data:') || rawSrc.startsWith('blob:')) return false;
  if (/^(https?:)?\/\//i.test(rawSrc)) return false;
  if (rawSrc.split('?', 1)[0].toLowerCase().endsWith('.svg')) return false;
  return true;
}

export function buildLowResPreviewUrl(
  src: StaticImport | string,
  options?: { lowResSrc?: string; unoptimized?: boolean }
): string | null {
  if (options?.lowResSrc) return options.lowResSrc;
  const { rawSrc, blurDataURL } = unwrapStaticImport(src);
  if (blurDataURL) return blurDataURL;
  if (isOptimizableLocalSrc(rawSrc, options?.unoptimized)) {
    return `/_next/image?url=${encodeURIComponent(rawSrc)}&w=${LOW_RES_WIDTH}&q=${LOW_RES_QUALITY}`;
  }
  return null;
}

function extractObjectClasses(imgClassName?: string): string {
  if (!imgClassName) return '';
  return imgClassName
    .split(/\s+/)
    .filter((token) => token.startsWith('object-'))
    .join(' ');
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Primary organic image diffusion loader for abay.tech.
 *
 * Stage 1: Displays an immediate low-resolution image (inline blurDataURL or
 *          /_next/image?w=48&q=25) softly blurred behind an overflow-hidden frame.
 * Stage 2: Concurrently fetches the real responsive high-resolution image via
 *          Next.js's optimizer, waits for load + img.decode(), then organically
 *          diffuses from soft atmospheric blur to razor-sharp clarity and unmounts
 *          Stage 1 so zero GPU filter cost lingers.
 */
export function DiffuseImage({
  src,
  alt,
  lowResSrc,
  fill = false,
  width,
  height,
  sizes,
  quality = 75,
  priority = false,
  loading,
  fetchPriority,
  unoptimized,
  className,
  imgClassName,
  objectFit,
  objectPosition,
  placeholderBg = DEFAULT_PLACEHOLDER_BG,
  durationMs,
  onLoad,
  onError,
}: DiffuseImageProps) {
  const effectiveDurationMs = durationMs ?? (priority ? 750 : 850);
  const { rawSrc, intrinsicWidth, intrinsicHeight } = useMemo(
    () => unwrapStaticImport(src),
    [src]
  );

  const canOptimize = isOptimizableLocalSrc(rawSrc, unoptimized);
  const previewSrc = useMemo(
    () => buildLowResPreviewUrl(src, { lowResSrc, unoptimized }),
    [src, lowResSrc, unoptimized]
  );

  const { props: highResImageProps } = getImageProps({
    src,
    alt,
    ...(fill
      ? { fill: true as const }
      : {
          width: width ?? intrinsicWidth,
          height: height ?? intrinsicHeight,
        }),
    sizes,
    quality,
    priority,
    loading: priority ? undefined : loading,
    placeholder: 'empty',
    unoptimized: !canOptimize,
  });

  const {
    src: highResSrc = rawSrc,
    srcSet: highResSrcSet,
    sizes: highResSizes,
    width: resolvedWidth,
    height: resolvedHeight,
    loading: resolvedLoading,
    decoding: resolvedDecoding,
    style: nextImgStyle,
  } = highResImageProps;

  // Preload LCP hero images via React 19 native preload()
  if (priority && highResSrc && typeof preload === 'function') {
    preload(highResSrc, {
      as: 'image',
      imageSrcSet: highResSrcSet,
      imageSizes: highResSizes,
      fetchPriority: fetchPriority ?? 'high',
    });
  }

  const [loadState, setLoadState] = useState<{ src: string; status: DiffuseStatus }>({
    src: highResSrc,
    status: 'loading',
  });
  const [lowResReadySrc, setLowResReadySrc] = useState<string | null>(null);
  const [lowResFailedSrc, setLowResFailedSrc] = useState<string | null>(null);

  const imgRef = useRef<HTMLImageElement | null>(null);
  const previewRef = useRef<HTMLImageElement | null>(null);
  const activeSrcRef = useRef(highResSrc);
  const rafRef = useRef<number | null>(null);

  activeSrcRef.current = highResSrc;

  const status: DiffuseStatus =
    loadState.src === highResSrc ? loadState.status : 'loading';

  const isInlinePreview = Boolean(previewSrc?.startsWith('data:'));
  const isLowResVisible =
    Boolean(previewSrc) &&
    lowResFailedSrc !== previewSrc &&
    (isInlinePreview || lowResReadySrc === previewSrc);

  // Check browser memory cache synchronously before paint so cached images
  // settle cleanly without flashing blurry.
  useLayoutEffect(() => {
    const img = imgRef.current;
    if (!img) return;

    if (img.complete) {
      if (img.naturalWidth > 0) {
        setLoadState({ src: highResSrc, status: 'settled' });
        onLoad?.();
      } else if (img.currentSrc) {
        setLoadState({ src: highResSrc, status: 'error' });
        onError?.();
      }
    }

    const preview = previewRef.current;
    if (preview && previewSrc && !isInlinePreview && preview.complete && preview.naturalWidth > 0) {
      setLowResReadySrc(previewSrc);
    }
  }, [highResSrc, previewSrc, isInlinePreview, onLoad, onError]);

  // Cleanup pending rAF on unmount or src swap
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [highResSrc]);

  // Guaranteed fallback cleanup from 'diffusing' -> 'settled' even if
  // transitionend is suppressed (background tab, hidden node, jsdom).
  useEffect(() => {
    if (status !== 'diffusing') return;
    const timer = window.setTimeout(() => {
      setLoadState((prev) =>
        prev.src === highResSrc && prev.status === 'diffusing'
          ? { src: highResSrc, status: 'settled' }
          : prev
      );
    }, effectiveDurationMs + 120);
    return () => window.clearTimeout(timer);
  }, [status, highResSrc, effectiveDurationMs]);

  const handleHighResLoad = useCallback(async () => {
    const capturedSrc = highResSrc;
    const img = imgRef.current;
    if (!img || img.naturalWidth === 0) return;

    if (typeof img.decode === 'function') {
      try {
        await img.decode();
      } catch {
        // Safari/WebKit can reject decode() on already-painted or animated images;
        // proceed with reveal since naturalWidth > 0.
      }
    }

    if (activeSrcRef.current !== capturedSrc) return;

    onLoad?.();

    if (prefersReducedMotion()) {
      setLoadState({ src: capturedSrc, status: 'settled' });
      return;
    }

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }
    // Double-rAF guarantees the browser paints the initial blurred frame
    // before transitioning to blur(0px), preventing a sudden pop to sharp.
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        if (activeSrcRef.current !== capturedSrc) return;
        setLoadState({ src: capturedSrc, status: 'diffusing' });
      });
    });
  }, [highResSrc, onLoad]);

  const handleHighResError = useCallback(() => {
    setLoadState({ src: highResSrc, status: 'error' });
    onError?.();
  }, [highResSrc, onError]);

  const handleTransitionEnd = useCallback(
    (e: React.TransitionEvent<HTMLDivElement>) => {
      if (
        e.target === e.currentTarget &&
        status === 'diffusing' &&
        e.propertyName === 'filter'
      ) {
        setLoadState({ src: highResSrc, status: 'settled' });
      }
    },
    [status, highResSrc]
  );

  const objectClasses = useMemo(() => extractObjectClasses(imgClassName), [imgClassName]);
  const sharedObjectStyle: CSSProperties = {
    ...(objectFit ? { objectFit } : fill && !objectClasses ? { objectFit: 'cover' } : {}),
    ...(objectPosition ? { objectPosition } : {}),
  };

  const opacityMs = Math.min(260, Math.round(effectiveDurationMs * 0.35));
  const stage2WrapperStyle: CSSProperties | undefined =
    status === 'loading'
      ? {
          opacity: 0,
          filter: 'blur(18px)',
          transform: 'scale(1.04)',
          willChange: 'opacity, filter, transform',
        }
      : status === 'diffusing'
        ? {
            opacity: 1,
            filter: 'blur(0px)',
            transform: 'scale(1)',
            transition: `opacity ${opacityMs}ms ease-out, filter ${effectiveDurationMs}ms ${DIFFUSE_EASE}, transform ${effectiveDurationMs}ms ${DIFFUSE_EASE}`,
            willChange: 'opacity, filter, transform',
          }
        : status === 'error'
          ? { opacity: 0 }
          : undefined;

  return (
    <div
      className={cn(
        fill ? 'absolute inset-0 overflow-hidden' : 'relative overflow-hidden',
        className
      )}
      data-diffuse-status={status}
    >
      {/* Stage 0 / Stage 1: Stone ground + softly blurred real low-res preview.
          Unmounted once settled so zero GPU filter overhead lingers. */}
      {status !== 'settled' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none"
          style={placeholderBg ? { backgroundColor: placeholderBg } : undefined}
        >
          {previewSrc && lowResFailedSrc !== previewSrc && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              ref={previewRef}
              src={previewSrc}
              alt=""
              aria-hidden="true"
              decoding="async"
              fetchPriority={priority ? 'high' : 'auto'}
              onLoad={() => setLowResReadySrc(previewSrc)}
              onError={() => setLowResFailedSrc(previewSrc)}
              className={cn('w-full h-full block', objectClasses || (fill ? 'object-cover' : ''))}
              style={{
                ...sharedObjectStyle,
                filter: 'blur(24px)',
                transform: 'scale(1.07)',
                animation: isLowResVisible
                  ? 'diffuseWarmup 950ms cubic-bezier(0.22, 1, 0.36, 1) forwards'
                  : undefined,
                opacity: isLowResVisible ? 1 : 0,
                transition: isInlinePreview ? undefined : 'opacity 160ms ease-out',
              }}
            />
          )}
        </div>
      )}

      {/* Stage 2: Dedicated diffusion wrapper preserves Tailwind group-hover:scale-* on <img> */}
      <div
        className={cn(fill ? 'absolute inset-0 z-[1]' : 'relative z-[1] block')}
        style={stage2WrapperStyle}
        onTransitionEnd={handleTransitionEnd}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          alt={alt}
          width={resolvedWidth}
          height={resolvedHeight}
          loading={resolvedLoading}
          decoding={resolvedDecoding ?? 'async'}
          fetchPriority={priority ? 'high' : fetchPriority}
          sizes={highResSizes}
          srcSet={highResSrcSet}
          onLoad={handleHighResLoad}
          onError={handleHighResError}
          className={cn(fill ? 'w-full h-full block' : 'block', imgClassName)}
          style={{
            ...(fill ? { position: 'absolute', inset: 0, width: '100%', height: '100%' } : nextImgStyle),
            ...sharedObjectStyle,
          }}
          // Keep src last so Safari evaluates sizes & srcSet before fetching
          src={highResSrc}
        />
      </div>
    </div>
  );
}

export default DiffuseImage;
