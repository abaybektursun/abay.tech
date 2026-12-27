'use client';

import { useMemo, useState } from 'react';
import { AnimatePresence, motion, type Variants } from 'framer-motion';
import { Plus } from 'lucide-react';
import type { Post, SeriesNode } from '@/lib/posts-types';
import { formatDateShort } from '@/lib/posts-types';
import PostCard from './PostCard';

const EASE = [0.23, 1, 0.32, 1] as const;
const SHARED = { duration: 0.5, ease: EASE };

const ghost2Variants: Variants = {
  idle: { y: 12, x: 8, rotate: 1.5, opacity: 0.5, scale: 0.97 },
  hover: { y: 22, x: 26, rotate: 2.8, opacity: 0.85, scale: 0.97 },
  expanded: { y: 0, x: 0, rotate: 0, opacity: 0, scale: 1 },
};
const ghost1Variants: Variants = {
  idle: { y: 6, x: 4, rotate: 0.75, opacity: 0.75, scale: 0.985 },
  hover: { y: 12, x: 13, rotate: 1.4, opacity: 0.95, scale: 0.985 },
  expanded: { y: 0, x: 0, rotate: 0, opacity: 0, scale: 1 },
};
const headerVariants: Variants = {
  idle: { y: 0, boxShadow: '0 1px 2px rgba(10,10,9,0.03)' },
  hover: { y: -2, boxShadow: '0 10px 28px -10px rgba(10,10,9,0.1)' },
  expanded: { y: 0, boxShadow: '0 6px 20px -10px rgba(10,10,9,0.07)' },
};
const iconVariants: Variants = {
  idle: { rotate: 0, scale: 1 },
  hover: { rotate: 0, scale: 1.06 },
  expanded: { rotate: 45, scale: 1 },
};
const listVariants: Variants = {
  collapsed: { transition: { staggerChildren: 0.025, staggerDirection: -1 } },
  open: { transition: { staggerChildren: 0.05, delayChildren: 0.1 } },
};
const listItemVariants: Variants = {
  collapsed: { opacity: 0, y: -6 },
  open: { opacity: 1, y: 0 },
};

type ChildItem =
  | { kind: 'post'; date: string; post: Post }
  | { kind: 'series'; date: string; node: SeriesNode };

export default function SeriesStackCard({ node }: { node: SeriesNode }) {
  const [expanded, setExpanded] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [clipped, setClipped] = useState(true);
  const state = expanded ? 'expanded' : hovered ? 'hover' : 'idle';

  const children: ChildItem[] = useMemo(() => {
    const out: ChildItem[] = [];
    for (const p of node.directPosts) out.push({ kind: 'post', date: p.date, post: p });
    for (const s of node.subSeries) out.push({ kind: 'series', date: s.latestDate, node: s });
    out.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return out;
  }, [node]);

  const range =
    formatDateShort(node.earliestDate) === formatDateShort(node.latestDate)
      ? formatDateShort(node.latestDate)
      : `${formatDateShort(node.earliestDate)} – ${formatDateShort(node.latestDate)}`;

  return (
    <motion.div
      initial={false}
      animate={state}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
    >
      <div className="py-6">
        <div className="relative">
          <motion.div
            aria-hidden
            className="absolute inset-0 rounded-2xl bg-[#FAF9F7] ring-1 ring-black/[0.06] pointer-events-none"
            style={{ transformOrigin: 'center bottom' }}
            variants={ghost2Variants}
            transition={SHARED}
          />
          <motion.div
            aria-hidden
            className="absolute inset-0 rounded-2xl bg-white ring-1 ring-black/[0.07] pointer-events-none"
            style={{ transformOrigin: 'center bottom' }}
            variants={ghost1Variants}
            transition={SHARED}
          />
          <motion.div
            role="button"
            tabIndex={0}
            onClick={() => setExpanded((v) => !v)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setExpanded((v) => !v);
              }
            }}
            aria-expanded={expanded}
            variants={headerVariants}
            transition={SHARED}
            className="relative w-full text-left rounded-2xl bg-white ring-1 ring-black/[0.07] px-6 py-7 cursor-pointer transition-colors duration-200 hover:bg-[#FAF9F7] focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/20"
          >
            <div className="flex items-start justify-between gap-6">
              <div className="flex-1 space-y-2.5">
                <h2 className="font-medium text-[20px] sm:text-[21px] tracking-[-0.02em] leading-[1.26] text-neutral-950">
                  {node.meta.label}
                </h2>
                <p className="text-[15px] leading-[1.64] text-[#575652]">{node.meta.blurb}</p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 font-mono text-[12px] text-[#666560] tabular-nums">
                  <span>
                    {node.totalCount} posts · {range}
                  </span>
                  {node.meta.featuredLink && (
                    <>
                      <span aria-hidden className="select-none text-[#A3A29C]">
                        &middot;
                      </span>
                      <a
                        href={node.meta.featuredLink.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => e.stopPropagation()}
                        className="text-neutral-800 underline decoration-black/20 underline-offset-4 hover:text-neutral-950 hover:decoration-neutral-950 transition-colors"
                      >
                        {node.meta.featuredLink.label} ↗
                      </a>
                    </>
                  )}
                </div>
              </div>
              <motion.span
                aria-hidden
                className="mt-1 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#F7F7F5] text-[#666560] group-hover:text-neutral-950 transition-colors shrink-0 select-none"
                variants={iconVariants}
                transition={SHARED}
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              </motion.span>
            </div>
          </motion.div>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="list-wrap"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            onAnimationStart={() => setClipped(true)}
            onAnimationComplete={(def) => {
              const h =
                def && typeof def === 'object' && 'height' in def
                  ? (def as { height?: unknown }).height
                  : undefined;
              if (h === 'auto') setClipped(false);
            }}
            style={{ overflow: clipped ? 'hidden' : 'visible' }}
          >
            <motion.div
              className="mt-1 pl-4 sm:pl-6 divide-y divide-black/[0.06]"
              variants={listVariants}
              initial="collapsed"
              animate="open"
              exit="collapsed"
            >
              {children.map((child) => (
                <motion.div
                  key={child.kind === 'post' ? child.post.slug : child.node.id}
                  variants={listItemVariants}
                  transition={{ duration: 0.35, ease: EASE }}
                >
                  {child.kind === 'post' ? (
                    <PostCard post={child.post} />
                  ) : (
                    <SeriesStackCard node={child.node} />
                  )}
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
