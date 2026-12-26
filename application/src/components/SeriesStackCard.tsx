'use client';

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import type { Post, SeriesNode } from '@/lib/posts-types';
import { formatDateShort } from '@/lib/posts-types';
import PostCard from './PostCard';

const EASE = [0.22, 1, 0.36, 1] as const;

type ChildItem =
  | { kind: 'post'; date: string; post: Post }
  | { kind: 'series'; date: string; node: SeriesNode };

function formatCompactRange(earliest: string, latest: string): string {
  const a = formatDateShort(earliest);
  const b = formatDateShort(latest);
  if (a === b) return b;
  const [mA, yA] = a.split(' ');
  const [mB, yB] = b.split(' ');
  if (yA && yA === yB) return `${mA} – ${mB} ${yB}`;
  return `${a} – ${b}`;
}

export default function SeriesStackCard({ node }: { node: SeriesNode }) {
  const [expanded, setExpanded] = useState(false);

  const children: ChildItem[] = useMemo(() => {
    const out: ChildItem[] = [];
    for (const p of node.directPosts) out.push({ kind: 'post', date: p.date, post: p });
    for (const s of node.subSeries) out.push({ kind: 'series', date: s.latestDate, node: s });
    out.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return out;
  }, [node]);

  const range = formatCompactRange(node.earliestDate, node.latestDate);

  return (
    <div>
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="group w-full text-left px-5 sm:px-6 py-5 rounded-xl bg-[#F7F7F5] hover:bg-[#EFEFEA] transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/20"
      >
        <div className="flex items-start justify-between gap-6">
          <div className="flex-1 space-y-2">
            <div className="font-mono text-[10.5px] sm:text-[11px] uppercase tracking-[0.09em] sm:tracking-[0.14em] text-[#666560] tabular-nums">
              Series · {node.totalCount} essays · {range}
            </div>
            <h2 className="font-display font-medium text-[21px] sm:text-[22px] tracking-[-0.02em] leading-[1.24] text-neutral-950">
              {node.meta.label}
            </h2>
            <p className="text-[15px] leading-[1.64] text-[#575652]">
              {node.meta.blurb}
            </p>
          </div>

          <span
            aria-hidden
            className="mt-1 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#575652] group-hover:text-neutral-950 transition-colors shrink-0"
          >
            <motion.span
              animate={{ rotate: expanded ? 45 : 0 }}
              transition={{ duration: 0.28, ease: EASE }}
              className="inline-flex"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            </motion.span>
          </span>
        </div>
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="series-children"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.38, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="mt-3 pl-5 space-y-2">
              {children.map((child) => (
                <div key={child.kind === 'post' ? child.post.slug : child.node.id}>
                  {child.kind === 'post' ? (
                    <PostCard post={child.post} />
                  ) : (
                    <SeriesStackCard node={child.node} />
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
