'use client';

import Link from 'next/link';
import ThreeWrapper from '@/components/404/ThreeWrapper';

const buttonClass =
  'px-5 py-2.5 rounded-full bg-white/85 text-neutral-950 text-sm font-medium backdrop-blur-md border border-black/10 hover:bg-white hover:border-black/20 transition-all duration-200';

export default function NotFound() {
  return (
    <div className="relative -my-8 md:-my-12 h-viewport overflow-hidden">
      <ThreeWrapper />

      <div className="absolute inset-0 z-20 flex items-end justify-center pb-24 px-6 pointer-events-none">
        <div className="flex gap-3 pointer-events-auto">
          <Link href="/" className={buttonClass}>
            Go Home
          </Link>
          <button
            type="button"
            onClick={() => window.history.back()}
            className={buttonClass}
          >
            Go Back
          </button>
        </div>
      </div>
    </div>
  );
}
