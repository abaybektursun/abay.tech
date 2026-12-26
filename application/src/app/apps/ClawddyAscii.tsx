'use client';

import { useEffect, useRef } from 'react';

const FPS = 24;
const FRAME_MS = 1000 / FPS;

class FrameLoop {
  private raf: number | null = null;
  private last = -1;
  constructor(private onTick: () => void) {}
  start() {
    if (this.raf != null) return;
    this.raf = requestAnimationFrame(this.tick);
  }
  stop() {
    if (this.raf != null) cancelAnimationFrame(this.raf);
    this.raf = null;
    this.last = -1;
  }
  private tick = (t: number) => {
    if (this.last === -1) this.last = t;
    let dt = t - this.last;
    // Clamp catch-up after tab switch
    if (dt > FRAME_MS * 4) {
      this.last = t;
      dt = FRAME_MS;
    }
    while (dt >= FRAME_MS) {
      this.onTick();
      dt -= FRAME_MS;
      this.last += FRAME_MS;
    }
    this.raf = requestAnimationFrame(this.tick);
  };
}

export default function ClawddyAscii() {
  const containerRef = useRef<HTMLDivElement>(null);
  const preRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    import('./clawddy-frames.json').then((mod) => {
      if (cancelled) return;
      const frames = (mod.default as string[][]).map((lines) =>
        lines.map((line) => `<div>${line || '&nbsp;'}</div>`).join('')
      );
      if (frames.length === 0) return;

      let idx = 0;
      const render = () => {
        if (preRef.current) {
          preRef.current.innerHTML = frames[idx];
        }
      };

      render();

      if (
        typeof window === 'undefined' ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        return;
      }

      const loop = new FrameLoop(() => {
        idx = (idx + 1) % frames.length;
        render();
      });

      let visible = true;
      let onScreen = true;
      const sync = () => (visible && onScreen ? loop.start() : loop.stop());

      const onVis = () => {
        visible = document.visibilityState === 'visible';
        sync();
      };
      const onBlur = () => {
        visible = false;
        sync();
      };
      const onFocus = () => {
        visible = document.visibilityState === 'visible';
        sync();
      };

      document.addEventListener('visibilitychange', onVis);
      window.addEventListener('blur', onBlur);
      window.addEventListener('focus', onFocus);

      let io: IntersectionObserver | null = null;
      const target = containerRef.current;
      if (target && 'IntersectionObserver' in window) {
        io = new IntersectionObserver(
          (entries) => {
            onScreen = entries[0]?.isIntersecting ?? true;
            sync();
          },
          { threshold: 0.01 }
        );
        io.observe(target);
      }

      sync();

      cleanup = () => {
        loop.stop();
        document.removeEventListener('visibilitychange', onVis);
        window.removeEventListener('blur', onBlur);
        window.removeEventListener('focus', onFocus);
        io?.disconnect();
      };
    });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="clawddy-ascii w-full h-full flex items-center justify-center overflow-hidden"
      style={{ containerType: 'size' }}
    >
      <pre
        ref={preRef}
        aria-hidden
        className="leading-[1] tracking-[0] text-neutral-500 select-none whitespace-pre"
        style={{
          fontFamily: 'var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, monospace',
          fontSize: 'min(calc(100cqh / 28), calc(100cqw / 26))',
          fontVariantLigatures: 'none',
        }}
      />
      <style jsx>{`
        .clawddy-ascii :global(.o) {
          color: #d76a45;
        }
        .clawddy-ascii :global(.b) {
          color: rgb(23 23 23);
          font-weight: 500;
        }
        .clawddy-ascii :global(.s) {
          color: rgb(163 163 163);
        }
      `}</style>
    </div>
  );
}
