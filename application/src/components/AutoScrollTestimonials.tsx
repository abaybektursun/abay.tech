// src/components/AutoScrollTestimonials.tsx
'use client';

import Link from 'next/link';
import type { Review } from '@/interfaces';

interface AutoScrollReviewsProps {
  reviews: Review[];
}

function getInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();
}

const ReviewCard = ({ review }: { review: Review }) => (
  <Link
    href={`/testimonials?highlight=${encodeURIComponent(review.content)}`}
    className="block w-[300px] sm:w-[320px] p-5 rounded-xl bg-white ring-1 ring-black/[0.06] hover:bg-[#F7F7F5]/70 hover:ring-black/[0.1] transition-colors duration-200 shrink-0"
  >
    <div className="flex gap-3.5">
      <div
        aria-hidden="true"
        className="w-9 h-9 rounded-full bg-[#F7F7F5] ring-1 ring-black/[0.05] flex items-center justify-center text-[11.5px] font-medium text-[#575652] shrink-0"
      >
        {getInitials(review.name)}
      </div>
      <div className="min-w-0">
        <h3 className="text-[14px] font-medium leading-snug text-[#0A0A09] truncate">{review.name}</h3>
        <p className="text-[12.5px] text-[#666560] truncate">{review.role}</p>
        <p className="mt-2.5 text-[13.5px] leading-[1.6] text-[#3B3A37] line-clamp-3">{review.content}</p>
      </div>
    </div>
  </Link>
);

export function AutoScrollReviews({ reviews }: AutoScrollReviewsProps) {
  return (
    <div className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-16 z-10 bg-gradient-to-r from-white to-transparent"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 w-16 z-10 bg-gradient-to-l from-white to-transparent"
      />

      {/* py/px give the 1px rings room inside overflow-hidden. */}
      <div className="flex gap-4 py-1 px-px w-max animate-marquee hover:[animation-play-state:paused]">
        {[...reviews, ...reviews].map((review, index) => (
          <ReviewCard key={`${review.name}-${index}`} review={review} />
        ))}
      </div>
    </div>
  );
}

export default AutoScrollReviews;
