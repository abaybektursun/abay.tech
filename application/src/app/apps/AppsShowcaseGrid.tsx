'use client';

import Link from 'next/link';
import { useRef, type RefObject } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import Live3DPlate from '@/components/live-3d/Live3DPlate';
import { APPS, type AppItem } from '@/lib/apps-data';
import ClawddyAscii from './ClawddyAscii';
import FuelOSIcon from './FuelOSIcon';
import growthSphereImg from './growth-tools/opengraph-image.jpg';

const ease = [0.16, 1, 0.3, 1] as const;
const SPRING = { stiffness: 180, damping: 24, mass: 0.6 } as const;

const ORDERED_APPS = [...APPS].sort((a, b) => Number(b.year) - Number(a.year));

const APP_PLATFORM: Record<string, string> = {
  clawddy: 'macOS',
  fuelos: 'iOS',
  'growth-tools': 'Web',
};

function GrowthToolsMark({ card }: { card: RefObject<HTMLDivElement | null> }) {
  return (
    <div
      className="relative transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] [transform:translateZ(0)] group-hover:[transform:translateZ(28px)]"
      style={{ width: '104px', height: '104px', transformStyle: 'preserve-3d' }}
    >
      <div className="relative w-full h-full rounded-full overflow-hidden bg-white ring-1 ring-black/[0.06] shadow-[0_10px_24px_-12px_rgba(0,0,0,0.16)]">
        <Live3DPlate
          plateId="growth-tools"
          src={growthSphereImg}
          alt="Growth Tools"
          priority
          sizes="406px" // the 1200x630 still is 406px wide once it covers the 104px circle at 2.05x
          pointerArea={card}
          imgClassName="object-cover object-[50%_42%] scale-[2.05]"
        />
      </div>
    </div>
  );
}

function ClawddyMark() {
  return (
    <div
      className="relative flex items-center justify-center w-[248px] h-[140px] -mt-3 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] [transform:translateZ(0)] group-hover:[transform:translateZ(28px)]"
      style={{ transformStyle: 'preserve-3d' }}
    >
      <ClawddyAscii />
    </div>
  );
}

function ProjectCard({ app, i }: { app: AppItem; i: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const hover = useMotionValue(0);

  const sx = useSpring(mx, SPRING);
  const sy = useSpring(my, SPRING);
  const sh = useSpring(hover, { stiffness: 140, damping: 22 });

  const rotateX = useTransform(sy, [-0.5, 0.5], [3.5, -3.5]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-4.5, 4.5]);
  const liftX = useTransform(sx, [-0.5, 0.5], [-2, 2]);
  const liftY = useTransform(sy, [-0.5, 0.5], [-2, 2]);

  const specX = useTransform(sx, [-0.5, 0.5], [15, 85]);
  const specY = useTransform(sy, [-0.5, 0.5], [15, 85]);
  const specOpacity = useTransform(sh, [0, 1], [0, 0.45]);
  const specBg = useMotionTemplate`radial-gradient(240px circle at ${specX}% ${specY}%, rgba(255,255,255,${specOpacity}), transparent 62%)`;

  const onMove = (e: React.MouseEvent) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };

  const onEnter = () => hover.set(1);
  const onLeave = () => {
    mx.set(0);
    my.set(0);
    hover.set(0);
  };

  const Inner = (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease, delay: i * 0.06 }}
      className="relative h-[232px] md:h-[304px] rounded-2xl bg-[#F7F7F5] hover:bg-[#F2F2EE] ring-1 ring-black/[0.05] overflow-hidden group transition-colors duration-300"
      style={{
        rotateX,
        rotateY,
        transformStyle: 'preserve-3d',
        transformPerspective: 1100,
      }}
    >
      <motion.div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{ background: specBg }}
      />

      <motion.div
        className="relative h-full p-6 flex flex-col justify-between"
        style={{ x: liftX, y: liftY, transform: 'translateZ(20px)' }}
      >
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] tabular-nums tracking-[0.06em] text-[#666560]">
            {APP_PLATFORM[app.id] ?? app.stack[0]} · {app.year}
          </span>
          {app.external ? (
            <ArrowUpRight className="w-3.5 h-3.5 text-[#8A8984] group-hover:text-neutral-950 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          ) : (
            <ArrowRight className="w-3.5 h-3.5 text-[#8A8984] group-hover:text-neutral-950 transition-all duration-200 group-hover:translate-x-0.5" />
          )}
        </div>

        <div className="flex-1 flex items-center justify-center min-h-0">
          {app.id === 'clawddy' && <ClawddyMark />}
          {app.id === 'fuelos' && <FuelOSIcon />}
          {app.id === 'growth-tools' && <GrowthToolsMark card={ref} />}
        </div>

        <div>
          <h3 className="font-display font-medium text-[21px] leading-[1.18] tracking-[-0.02em] text-neutral-950">
            {app.title}
          </h3>
          <p className="mt-1 text-[13.5px] leading-[1.52] text-[#575652]">
            {app.tagline}
          </p>
        </div>
      </motion.div>
    </motion.div>
  );

  return app.external ? (
    <a
      href={app.href}
      target="_blank"
      rel="noopener noreferrer"
      className="block rounded-2xl active:scale-[0.99] transition-transform duration-150"
      style={{ WebkitTapHighlightColor: 'transparent' }}
    >
      {Inner}
    </a>
  ) : (
    <Link
      href={app.href}
      className="block rounded-2xl active:scale-[0.99] transition-transform duration-150"
      style={{ WebkitTapHighlightColor: 'transparent' }}
    >
      {Inner}
    </Link>
  );
}

export function AppsShowcaseGrid() {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-3 gap-6"
      style={{ perspective: 1400 }}
    >
      {ORDERED_APPS.map((app, i) => (
        <ProjectCard key={app.id} app={app} i={i} />
      ))}
    </div>
  );
}
