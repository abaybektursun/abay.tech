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
import { cn } from '@/lib/utils';

type StaticImport = StaticImageData | { default: StaticImageData };
type DiffuseStatus = 'loading' | 'diffusing' | 'settled' | 'error';

export interface ProgressiveStage {
  key: string;
  src: string;
  isInline: boolean;
  /** Starting blur when this stage fades in (matches previous stage's resting blur). */
  blurFromPx: number;
  /** Resting optical blur matching this stage's resolution. */
  blurToPx: number;
  scaleFrom: number;
  scaleTo: number;
}

export interface DiffuseImageProps {
  src: StaticImport | string;
  alt: string;
  /** Optional explicit low-resolution preview URL. */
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
  /** Base stone tone shown before Stage 0 arrives. Pass null for transparent PNGs. */
  placeholderBg?: string | null;
  /** Transition duration in ms for each optical interpolation step. */
  durationMs?: number;
  onLoad?: () => void;
  onError?: () => void;
}

const LOW_RES_WIDTH = 48;
const LOW_RES_QUALITY = 25;
const DIFFUSE_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const DEFAULT_PLACEHOLDER_BG = '#F7F7F5';

/**
 * Valid Next.js imageSizes / qualities rungs for genuine multi-resolution
 * progressive pyramid loading. All rungs + full-res fetch concurrently with
 * zero artificial delay; smaller rungs get higher fetchPriority so they arrive
 * first over the wire while full-res is already in-flight.
 */
const PYRAMID_RUNGS = [
  { width: 48, quality: 25, blurFromPx: 18, blurToPx: 11, scaleFrom: 1.045, scaleTo: 1.025 },
  { width: 128, quality: 45, blurFromPx: 11, blurToPx: 5, scaleFrom: 1.025, scaleTo: 1.012 },
  { width: 384, quality: 60, blurFromPx: 5, blurToPx: 1.5, scaleFrom: 1.012, scaleTo: 1.003 },
] as const;

/**
 * Tracks full-res image URLs already decoded in this browser session so
 * repeat mounts / SPA navigations settle instantaneously with zero re-fetch.
 */
const settledSrcCache = new Set<string>();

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

function inferMaxTargetWidth(width?: number, sizes?: string): number | undefined {
  if (typeof width === 'number' && width > 0) {
    return width * 2; // account for 2x retina
  }
  if (sizes) {
    const simplePx = sizes.trim().match(/^(\d+(?:\.\d+)?)px$/);
    if (simplePx) {
      return Math.round(parseFloat(simplePx[1]) * 2);
    }
  }
  return undefined;
}

/**
 * Builds the ordered list of genuine intermediate resolutions for an image.
 * Only true inline data: URIs are marked isInline (never dev-mode /_next/image?w=8 URLs).
 */
export function buildProgressiveStages(
  src: StaticImport | string,
  options?: {
    lowResSrc?: string;
    unoptimized?: boolean;
    width?: number;
    sizes?: string;
  }
): ProgressiveStage[] {
  const { rawSrc, blurDataURL, intrinsicWidth } = unwrapStaticImport(src);
  const stages: ProgressiveStage[] = [];

  if (blurDataURL && blurDataURL.startsWith('data:')) {
    stages.push({
      key: 'blur-inline',
      src: blurDataURL,
      isInline: true,
      blurFromPx: 20,
      blurToPx: 18,
      scaleFrom: 1.055,
      scaleTo: 1.045,
    });
  }

  if (options?.lowResSrc) {
    stages.push({
      key: 'custom-low',
      src: options.lowResSrc,
      isInline: options.lowResSrc.startsWith('data:'),
      blurFromPx: 18,
      blurToPx: 10,
      scaleFrom: 1.04,
      scaleTo: 1.02,
    });
    return stages;
  }

  if (!isOptimizableLocalSrc(rawSrc, options?.unoptimized)) {
    return stages;
  }

  const maxTargetWidth = inferMaxTargetWidth(options?.width, options?.sizes);
  const ceiling =
    maxTargetWidth && intrinsicWidth
      ? Math.min(maxTargetWidth, intrinsicWidth)
      : maxTargetWidth ?? intrinsicWidth;

  for (const rung of PYRAMID_RUNGS) {
    if (ceiling && rung.width >= ceiling * 0.75) {
      continue;
    }
    stages.push({
      key: `w${rung.width}`,
      src: `/_next/image?url=${encodeURIComponent(rawSrc)}&w=${rung.width}&q=${rung.quality}`,
      isInline: false,
      blurFromPx: rung.blurFromPx,
      blurToPx: rung.blurToPx,
      scaleFrom: rung.scaleFrom,
      scaleTo: rung.scaleTo,
    });
  }

  return stages;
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
 * Genuine non-blocking multi-resolution progressive image loader for abay.tech.
 *
 * - Zero fake loading & zero artificial delay: all resolution rungs
 *   (inline blur -> w=48 -> w=128 -> w=384 -> full-res) fetch concurrently
 *   from t=0 so full-res is NEVER held back.
 * - Priority-ordered: smaller rungs use fetchPriority="high" so they arrive
 *   first on slow networks while full-res is already downloading in parallel.
 * - Monotonic smooth interpolation: as each real resolution decodes, it
 *   crossfades and smoothly interpolates optical blur & scale from the
 *   currently visible stage's exact blur down to its own Nyquist blur
 *   (18px -> 11px -> 5px -> 1.5px -> 0px). If full-res arrives early, it
 *   interpolates straight to 0px without waiting for lower rungs.
 * - Zero stuck states & zero lingering overhead: once settled, all lower
 *   layers unmount completely.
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
  const effectiveDurationMs = durationMs ?? 380;
  const { rawSrc, intrinsicWidth, intrinsicHeight } = useMemo(
    () => unwrapStaticImport(src),
    [src]
  );

  const canOptimize = isOptimizableLocalSrc(rawSrc, unoptimized);

  const stages = useMemo(
    () =>
      buildProgressiveStages(src, {
        lowResSrc,
        unoptimized,
        width,
        sizes,
      }),
    [src, lowResSrc, unoptimized, width, sizes]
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

  const isInitiallySettled = settledSrcCache.has(highResSrc);

  const [loadState, setLoadState] = useState<{ src: string; status: DiffuseStatus }>(() => ({
    src: highResSrc,
    status: isInitiallySettled ? 'settled' : 'loading',
  }));

  const [stageState, setStageState] = useState<{
    src: string;
    highestRevealed: number;
    revealedSet: number[];
  }>(() => ({
    src: highResSrc,
    highestRevealed: stages[0]?.isInline ? 0 : -1,
    revealedSet: stages[0]?.isInline ? [0] : [],
  }));

  const rootRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const stageRefs = useRef<(HTMLImageElement | null)[]>([]);
  const activeSrcRef = useRef(highResSrc);
  const rafsRef = useRef<number[]>([]);

  activeSrcRef.current = highResSrc;

  const status: DiffuseStatus =
    loadState.src === highResSrc
      ? loadState.status
      : settledSrcCache.has(highResSrc)
        ? 'settled'
        : 'loading';

  const activeStageState =
    stageState.src === highResSrc
      ? stageState
      : {
          src: highResSrc,
          highestRevealed: stages[0]?.isInline ? 0 : -1,
          revealedSet: stages[0]?.isInline ? [0] : [],
        };

  const scheduleDoubleRaf = useCallback((fn: () => void) => {
    const id1 = requestAnimationFrame(() => {
      const id2 = requestAnimationFrame(() => {
        fn();
      });
      rafsRef.current.push(id2);
    });
    rafsRef.current.push(id1);
  }, []);

  const revealStage = useCallback(
    (stageIdx: number, capturedSrc: string) => {
      const commit = () => {
        if (activeSrcRef.current !== capturedSrc) return;
        setStageState((prev) => {
          const base =
            prev.src === capturedSrc
              ? prev
              : {
                  src: capturedSrc,
                  highestRevealed: stages[0]?.isInline ? 0 : -1,
                  revealedSet: stages[0]?.isInline ? [0] : [],
                };
          if (stageIdx <= base.highestRevealed) return base;
          return {
            src: capturedSrc,
            highestRevealed: stageIdx,
            revealedSet: base.revealedSet.includes(stageIdx)
              ? base.revealedSet
              : [...base.revealedSet, stageIdx],
          };
        });
      };

      if (prefersReducedMotion()) {
        commit();
      } else {
        scheduleDoubleRaf(commit);
      }
    },
    [stages, scheduleDoubleRaf]
  );

  const handleStageLoad = useCallback(
    async (stageIdx: number) => {
      const capturedSrc = highResSrc;
      const el = stageRefs.current[stageIdx];
      if (!el || el.naturalWidth === 0) return;

      if (typeof el.decode === 'function') {
        try {
          await el.decode();
        } catch {
          // Proceed since naturalWidth > 0
        }
      }

      if (activeSrcRef.current !== capturedSrc) return;
      revealStage(stageIdx, capturedSrc);
    },
    [highResSrc, revealStage]
  );

  const handleHighResLoad = useCallback(async () => {
    const capturedSrc = highResSrc;
    const img = imgRef.current;
    if (!img || img.naturalWidth === 0) return;

    if (typeof img.decode === 'function') {
      try {
        await img.decode();
      } catch {
        // Proceed since naturalWidth > 0
      }
    }

    if (activeSrcRef.current !== capturedSrc) return;

    settledSrcCache.add(capturedSrc);
    onLoad?.();

    if (prefersReducedMotion()) {
      setLoadState({ src: capturedSrc, status: 'settled' });
      return;
    }

    scheduleDoubleRaf(() => {
      if (activeSrcRef.current !== capturedSrc) return;
      setLoadState({ src: capturedSrc, status: 'diffusing' });
    });
  }, [highResSrc, onLoad, scheduleDoubleRaf]);

  const handleHighResError = useCallback(() => {
    setLoadState({ src: highResSrc, status: 'error' });
    onError?.();
  }, [highResSrc, onError]);

  // Runs once per highResSrc on mount/hydration:
  // Reconciles with the pre-hydration DOM controller so images that already
  // progressed or settled before React hydrated never flicker or re-animate.
  useLayoutEffect(() => {
    if (status === 'settled' || status === 'error') return;

    const rootEl = rootRef.current;
    if (rootEl?.dataset.diffuseStatus === 'settled') {
      settledSrcCache.add(highResSrc);
      setLoadState({ src: highResSrc, status: 'settled' });
      onLoad?.();
      return;
    }

    const fullImg = imgRef.current;
    if (fullImg && fullImg.complete) {
      if (fullImg.naturalWidth > 0) {
        if (
          settledSrcCache.has(highResSrc) ||
          rootEl?.dataset.diffuseStatus === 'diffusing' ||
          prefersReducedMotion()
        ) {
          settledSrcCache.add(highResSrc);
          setLoadState({ src: highResSrc, status: 'settled' });
          onLoad?.();
        } else {
          settledSrcCache.add(highResSrc);
          onLoad?.();
          scheduleDoubleRaf(() => {
            if (activeSrcRef.current !== highResSrc) return;
            setLoadState({ src: highResSrc, status: 'diffusing' });
          });
        }
        return;
      } else if (fullImg.currentSrc) {
        setLoadState({ src: highResSrc, status: 'error' });
        onError?.();
        return;
      }
    }

    let highestCompleted = -1;
    stages.forEach((stage, idx) => {
      if (stage.isInline) return;
      const el = stageRefs.current[idx];
      if (el && el.complete && el.naturalWidth > 0) {
        highestCompleted = idx;
      }
    });
    if (highestCompleted >= 0) {
      revealStage(highestCompleted, highResSrc);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highResSrc]);

  // Cleanup pending rAFs on unmount or src swap
  useEffect(() => {
    return () => {
      for (const id of rafsRef.current) {
        cancelAnimationFrame(id);
      }
      rafsRef.current = [];
    };
  }, [highResSrc]);

  // Guaranteed fallback cleanup from 'diffusing' -> 'settled'
  useEffect(() => {
    if (status !== 'diffusing') return;
    const timer = window.setTimeout(() => {
      setLoadState((prev) =>
        prev.src === highResSrc && prev.status === 'diffusing'
          ? { src: highResSrc, status: 'settled' }
          : prev
      );
    }, effectiveDurationMs + 100);
    return () => window.clearTimeout(timer);
  }, [status, highResSrc, effectiveDurationMs]);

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

  const currentStage =
    activeStageState.highestRevealed >= 0 ? stages[activeStageState.highestRevealed] : undefined;
  const finalStartBlur = currentStage ? currentStage.blurToPx : 14;
  const finalStartScale = currentStage ? currentStage.scaleTo : 1.03;

  const opacityMs = Math.min(260, Math.round(effectiveDurationMs * 0.68));
  const highResWrapperStyle: CSSProperties | undefined =
    status === 'loading'
      ? {
          opacity: 0,
          filter: `blur(${finalStartBlur}px)`,
          transform: `scale(${finalStartScale})`,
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

  const stageLoadingAttr = priority ? 'eager' : resolvedLoading ?? 'lazy';

  return (
    <div
      ref={rootRef}
      suppressHydrationWarning
      className={cn(
        fill ? 'absolute inset-0 overflow-hidden' : 'relative overflow-hidden',
        className
      )}
      data-diffuse-status={status}
      data-diffuse-stage={status === 'settled' ? stages.length : activeStageState.highestRevealed}
      data-diffuse-duration={effectiveDurationMs}
      data-diffuse-blur={finalStartBlur}
      data-diffuse-scale={finalStartScale}
    >
      {/* Concurrent intermediate resolution pyramid — unmounted once settled */}
      {status !== 'settled' && (
        <div
          data-d-stages=""
          suppressHydrationWarning
          aria-hidden="true"
          className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none"
          style={placeholderBg ? { backgroundColor: placeholderBg } : undefined}
        >
          {stages.map((stage, idx) => {
            const isRevealed = stage.isInline || activeStageState.revealedSet.includes(idx);
            const isBaseLayer = idx === 0;
            const stageStyle: CSSProperties = stage.isInline
              ? {
                  ...sharedObjectStyle,
                  opacity: 1,
                  filter: `blur(${stage.blurToPx}px)`,
                  transform: `scale(${stage.scaleTo})`,
                }
              : isRevealed
                ? {
                    ...sharedObjectStyle,
                    opacity: 1,
                    filter: `blur(${stage.blurToPx}px)`,
                    transform: `scale(${stage.scaleTo})`,
                    transition: `opacity ${opacityMs}ms ease-out, filter ${effectiveDurationMs}ms ${DIFFUSE_EASE}, transform ${effectiveDurationMs}ms ${DIFFUSE_EASE}`,
                    willChange: 'opacity, filter, transform',
                  }
                : {
                    ...sharedObjectStyle,
                    opacity: isBaseLayer ? 1 : 0,
                    filter: `blur(${stage.blurFromPx}px)`,
                    transform: `scale(${stage.scaleFrom})`,
                    willChange: 'opacity, filter, transform',
                  };

            return (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={stage.key}
                ref={(el) => {
                  stageRefs.current[idx] = el;
                }}
                src={stage.src}
                alt=""
                aria-hidden="true"
                suppressHydrationWarning
                data-d-stage={stage.isInline ? undefined : idx}
                data-d-blur={stage.blurToPx}
                data-d-scale={stage.scaleTo}
                loading={stage.isInline ? 'eager' : stageLoadingAttr}
                decoding="async"
                fetchPriority={idx <= 1 ? 'high' : 'auto'}
                onLoad={stage.isInline ? undefined : () => void handleStageLoad(idx)}
                className={cn(
                  'absolute inset-0 w-full h-full block',
                  objectClasses || (fill ? 'object-cover' : '')
                )}
                style={stageStyle}
              />
            );
          })}
        </div>
      )}

      {/* Full-resolution image fetches immediately at t=0 with zero artificial delay */}
      <div
        suppressHydrationWarning
        className={cn(fill ? 'absolute inset-0 z-[1]' : 'relative z-[1] block')}
        style={highResWrapperStyle}
        onTransitionEnd={handleTransitionEnd}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          alt={alt}
          data-d-final="1"
          width={resolvedWidth}
          height={resolvedHeight}
          loading={resolvedLoading}
          decoding={resolvedDecoding ?? 'async'}
          fetchPriority={fetchPriority ?? (priority ? 'auto' : 'low')}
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
