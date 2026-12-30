'use client';

import * as React from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  AI_PROVENANCE,
  EXECUTION_TIERS,
  PROSE_TIERS,
  provenanceLabel,
  type AiProvenance,
} from '@/lib/ai-provenance';
import { cn } from '@/lib/utils';

/**
 * Article eyebrow row: the eyebrow text on the left, the AI tag on the right.
 * Clean single baseline with readable contrast and interactive details popover.
 */
export function PostEyebrowWithProvenance({
  ai: entry,
  children,
  className,
}: {
  ai: string | AiProvenance;
  children: React.ReactNode;
  className?: string;
}) {
  const ai = typeof entry === 'string' ? AI_PROVENANCE[entry] : entry;
  if (!ai) throw new Error(`No AI provenance entry for post "${entry}"`);

  const axes = [
    { tier: EXECUTION_TIERS[ai.execution], axis: 'research & code' },
    { tier: PROSE_TIERS[ai.prose], axis: 'writing' },
  ];
  const handmade = ai.execution === 'manual' && ai.prose === 'human';

  return (
    <div
      className={cn(
        'flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#666560]',
        className
      )}
    >
      <div>{children}</div>

      <Popover>
        <PopoverTrigger className="group inline-flex items-center gap-1 rounded-sm uppercase transition-colors hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/20 data-[state=open]:text-neutral-950">
          <span className="sr-only">How AI was used: </span>
          {provenanceLabel(ai)}
          <svg
            width="8"
            height="8"
            viewBox="0 0 8 8"
            fill="none"
            aria-hidden
            className="transition-transform duration-200 group-data-[state=open]:rotate-180"
          >
            <path
              d="M2 3L4 5L6 3"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </PopoverTrigger>

        <PopoverContent
          align="end"
          sideOffset={8}
          collisionPadding={16}
          className="max-h-[var(--radix-popover-content-available-height)] overflow-y-auto w-[calc(100vw-2rem)] sm:w-80 rounded-xl border-black/[0.08] bg-white p-4 font-sans normal-case tracking-normal text-[13px] leading-relaxed text-[#575652] shadow-[0_12px_32px_-12px_rgba(0,0,0,0.14)]"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#666560]">
            How this was made
          </p>

          <dl className="mt-3 space-y-3">
            {axes.map(({ tier, axis }) => (
              <div key={axis}>
                <dt className="font-medium text-neutral-950">
                  {tier.label} <span className="font-normal text-[#666560]">· {axis}</span>
                </dt>
                <dd>{tier.description}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-4 space-y-2.5 rounded-lg bg-[#F7F7F5] p-3">
            <p>{ai.summary}</p>
            <p>
              <span className="font-medium text-neutral-950">My role.</span> {ai.humanRole}
            </p>
            {!handmade && (
              <p className="font-mono text-[11px] text-[#666560]">Built with Claude Code</p>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
