// src/components/ReviewWithHighlight.tsx
'use client';

import { useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import type { Review } from '@/interfaces';

function getInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();
}

export function ReviewWithHighlight({ review }: { review: Review }) {
  const searchParams = useSearchParams();
  const isHighlighted = searchParams.get('highlight') === review.content;
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (isHighlighted && ref.current) {
      ref.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [isHighlighted]);

  return (
    <article
      ref={ref}
      className={`flex gap-4 p-5 rounded-xl transition-colors duration-200 ${
        isHighlighted ? 'bg-[#F7F7F5] ring-1 ring-black/[0.08]' : 'hover:bg-[#F7F7F5]/70'
      }`}
    >
      <div
        aria-hidden="true"
        className="w-10 h-10 rounded-full bg-[#F7F7F5] ring-1 ring-black/[0.06] flex items-center justify-center text-[12px] font-medium text-[#575652] shrink-0"
      >
        {getInitials(review.name)}
      </div>
      <div className="min-w-0">
        <h2 className="text-[15px] font-medium text-neutral-950 leading-snug">{review.name}</h2>
        <p className="text-[13px] text-[#666560] mt-0.5">{review.role}</p>
        <p className="mt-3 text-[14.5px] leading-[1.75] text-[#3B3A37]">{review.content}</p>
      </div>
    </article>
  );
}

export default ReviewWithHighlight;
