// src/components/reviews.tsx
import Link from 'next/link';
import { Suspense } from 'react';
import { ArrowLeft } from 'lucide-react';
import ReviewWithHighlight from './ReviewWithHighlight';
import type { Review } from '@/interfaces';

/* A single centered reading column, not the site-wide Container. */
export function Reviews({
  reviews,
  showHeader = true,
}: {
  reviews: Review[];
  showHeader?: boolean;
}) {
  return (
    <div className="mx-auto max-w-2xl px-5 sm:px-6 pt-4 sm:pt-8 pb-12 animate-fade-up">
      {showHeader && (
        <header className="space-y-3">
          <Link
            href="/consulting"
            className="inline-flex items-center gap-1.5 text-[13px] text-[#666560] hover:text-neutral-950 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Consulting</span>
          </Link>
          <h1 className="font-display text-[28px] sm:text-[32px] font-medium tracking-[-0.025em] text-neutral-950">
            Testimonials
          </h1>
        </header>
      )}

      <div className="mt-8 space-y-5">
        {reviews.map((review) => (
          <Suspense key={review.content} fallback={null}>
            <ReviewWithHighlight review={review} />
          </Suspense>
        ))}
      </div>
    </div>
  );
}

export default Reviews;
