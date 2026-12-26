// src/components/RotatingText.tsx
'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';

const TITLES = [
  'an independent researcher',
  'an ML engineer',
  'one with the universe',
  'loving awareness',
] as const;

/*
 * Inline on the same line as the text before it. The invisible ::after holds the
 * longest title so the width never changes between titles. align-bottom lines the
 * box up with the line box; the 0.06em padding (cancelled by the negative margin)
 * gives descenders room inside overflow-hidden without moving the baseline.
 */
export default function RotatingText() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % TITLES.length);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <span className="relative inline-grid align-bottom overflow-hidden pb-[0.06em] -mb-[0.06em] font-medium text-neutral-950 whitespace-nowrap after:content-['an_independent_researcher'] after:col-start-1 after:row-start-1 after:invisible after:pointer-events-none after:select-none">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={currentIndex}
          initial={{ y: '65%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          exit={{ y: '-65%', opacity: 0 }}
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          className="col-start-1 row-start-1 block"
        >
          {TITLES[currentIndex]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
