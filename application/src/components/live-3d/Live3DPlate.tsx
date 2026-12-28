'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import type { StaticImageData } from 'next/image';
import DiffuseImage from '@/components/DiffuseImage';
import { detectGpuProfile, isBatteryHealthy } from '@/lib/gpu-tier';
import type { Live3DPlateId } from '@/lib/live-3d-registry';
import { cn } from '@/lib/utils';
import type { PlateFactory } from './StudioEngine';

type PlateStatus = 'idle' | 'loading' | 'active' | 'fallback';

interface EngineHandle {
  setVisible: (id: string, visible: boolean) => void;
  setSize: (id: string, width: number, height: number) => void;
  setPointer: (id: string, normX: number, normY: number, hovered: boolean) => void;
}

/** Each plate's code and assets are fetched only when that plate comes near the viewport. */
const PLATE_LOADERS: Record<Live3DPlateId, () => Promise<PlateFactory>> = {
  'steering-along-a-curve': async () => {
    const { loadBlenderSteeringAssets, createBlenderSteeringPlate } = await import(
      './plates/BlenderSteeringPlate'
    );
    const assets = await loadBlenderSteeringAssets();
    return (_envMap, renderer) => createBlenderSteeringPlate(renderer, assets);
  },
  'post-training-inkling-2-mini': async () => {
    const { loadBlenderInklingAssets, createBlenderInklingPlate } = await import(
      './plates/BlenderInklingPlate'
    );
    const assets = await loadBlenderInklingAssets();
    return (_envMap, renderer) => createBlenderInklingPlate(renderer, assets);
  },
  hyrox: async () => {
    const { loadBlenderHyroxAssets, createBlenderHyroxPlate } = await import(
      './plates/BlenderHyroxPlate'
    );
    const assets = await loadBlenderHyroxAssets();
    return (_envMap, renderer) => createBlenderHyroxPlate(renderer, assets);
  },
  'growth-tools': async () => {
    const { loadBlenderGrowthOrbAssets, createBlenderGrowthOrbPlate } = await import(
      './plates/BlenderGrowthOrbPlate'
    );
    const assets = await loadBlenderGrowthOrbAssets();
    return (_envMap, renderer) => createBlenderGrowthOrbPlate(renderer, assets);
  },
  cardiovascular: async () => {
    const { loadBlenderCardiovascularAssets, createBlenderCardiovascularPlate } = await import(
      './plates/BlenderCardiovascularPlate'
    );
    const assets = await loadBlenderCardiovascularAssets();
    return (_envMap, renderer) => createBlenderCardiovascularPlate(renderer, assets);
  },
  chart_comprehension: async () => {
    const { loadBlenderChartComprehensionAssets, createBlenderChartComprehensionPlate } =
      await import('./plates/BlenderChartComprehensionPlate');
    const assets = await loadBlenderChartComprehensionAssets();
    return (_envMap, renderer) => createBlenderChartComprehensionPlate(renderer, assets);
  },
  copy_consulting: async () => {
    const { loadBlenderCopyConsultingAssets, createBlenderCopyConsultingPlate } = await import(
      './plates/BlenderCopyConsultingPlate'
    );
    const assets = await loadBlenderCopyConsultingAssets();
    return (_envMap, renderer) => createBlenderCopyConsultingPlate(renderer, assets);
  },
};

function resolveImageUrl(src: StaticImageData | string): string {
  if (typeof src === 'string') return src;
  return src.src;
}

function loadDecodedImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(() => resolve(img)).catch(() => resolve(img));
      } else {
        resolve(img);
      }
    };
    img.onerror = () => reject(new Error(`Failed to load plate image: ${url}`));
    img.src = url;
  });
}

export interface Live3DPlateProps {
  plateId: Live3DPlateId;
  src: StaticImageData | string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
  /** Element whose pointer drives the plate, when that is larger than the plate itself (e.g. its card). */
  pointerArea?: React.RefObject<HTMLElement | null>;
}

/**
 * Progressive Stage 3 media plate:
 *   Stage 1: Low-res blur preview (DiffuseImage)
 *   Stage 2: Crisp static high-res render (DiffuseImage)
 *   Stage 3: Seamless crossfade to real-time WebGL2 studio 3D on capable hardware
 *            (shared single WebGL2 context, zero-copy GPU blit, async shader compile,
 *            zero-idle-cost demand loop, and automatic frame-budget fallback).
 */
export default function Live3DPlate({
  plateId,
  src,
  alt,
  sizes = '(max-width: 768px) 100vw, 640px',
  priority,
  className,
  imgClassName,
  pointerArea,
}: Live3DPlateProps) {
  const reactId = useId();
  const instanceId = `${plateId}:${reactId}`;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<EngineHandle | null>(null);

  const [status, setStatus] = useState<PlateStatus>('idle');
  const [eligible, setEligible] = useState(false);

  // Step 1: Synchronous <1ms hardware gate before any Three.js chunk is fetched
  useEffect(() => {
    let cancelled = false;
    const profile = detectGpuProfile();
    if (profile.tier === 0) {
      setStatus('fallback');
      return;
    }
    void isBatteryHealthy().then((healthy) => {
      if (cancelled) return;
      if (!healthy) {
        setStatus('fallback');
        return;
      }
      setEligible(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Step 2: Lazy-load Three.js studio engine ONLY once eligible and near viewport
  useEffect(() => {
    if (!eligible) return;
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let unregister: (() => void) | null = null;
    let resizeObs: ResizeObserver | null = null;
    let mounted = false;

    const bootPlate = async () => {
      if (mounted || cancelled) return;
      mounted = true;
      setStatus('loading');

      const profile = detectGpuProfile();
      if (profile.tier === 0) {
        setStatus('fallback');
        return;
      }

      try {
        const [{ getStudioEngine }, factory] = await Promise.all([
          import('./StudioEngine'),
          PLATE_LOADERS[plateId](),
        ]);

        if (cancelled) return;
        const canvas = canvasRef.current;
        if (!canvas) {
          setStatus('fallback');
          return;
        }

        const engine = getStudioEngine();
        engineRef.current = engine;

        const rect = container.getBoundingClientRect();
        unregister = engine.register({
          id: instanceId,
          canvas,
          factory,
          profile,
          width: Math.max(1, rect.width),
          height: Math.max(1, rect.height),
          onReady: () => {
            if (!cancelled) setStatus('active');
          },
          onDegrade: () => {
            if (!cancelled) setStatus('fallback');
          },
        });

        resizeObs = new ResizeObserver((entries) => {
          const entry = entries[0];
          if (!entry) return;
          const { width, height } = entry.contentRect;
          if (width > 0 && height > 0) {
            engine.setSize(instanceId, width, height);
          }
        });
        resizeObs.observe(container);
      } catch {
        if (!cancelled) setStatus('fallback');
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          if (!mounted) {
            void bootPlate();
          } else {
            engineRef.current?.setVisible(instanceId, true);
          }
        } else if (mounted) {
          engineRef.current?.setVisible(instanceId, false);
        }
      },
      { rootMargin: '120px 0px' }
    );
    io.observe(container);

    return () => {
      cancelled = true;
      io.disconnect();
      resizeObs?.disconnect();
      unregister?.();
      engineRef.current = null;
    };
  }, [eligible, instanceId, plateId, src]);

  // Step 3: Pointer drives the active plate
  useEffect(() => {
    const area = pointerArea?.current ?? containerRef.current;
    if (status !== 'active' || !area) return;

    const handleMove = (e: PointerEvent) => {
      const rect = area.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, -(((e.clientY - rect.top) / rect.height) * 2 - 1)));
      engineRef.current?.setPointer(instanceId, nx, ny, true);
    };
    const handleLeave = () => engineRef.current?.setPointer(instanceId, 0, 0, false);

    area.addEventListener('pointermove', handleMove);
    area.addEventListener('pointerleave', handleLeave);
    return () => {
      area.removeEventListener('pointermove', handleMove);
      area.removeEventListener('pointerleave', handleLeave);
    };
  }, [instanceId, pointerArea, status]);

  return (
    <div
      ref={containerRef}
      data-live-3d={status}
      className={cn('relative h-full w-full overflow-hidden', className)}
    >
      {/* Stage 1 & 2: Always mounted underneath for instant paint & seamless fallback */}
      <DiffuseImage
        src={src}
        alt={alt}
        fill
        placeholderBg={null}
        sizes={sizes}
        priority={priority}
        imgClassName={imgClassName}
      />

      {/* Stage 3: Live WebGL2 studio canvas (blitted from single shared GPU context) */}
      {eligible && status !== 'fallback' && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-0 z-10 h-full w-full',
            'transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
            'group-hover:scale-[1.02]',
            status === 'active' ? 'opacity-100' : 'opacity-0'
          )}
        />
      )}
    </div>
  );
}
