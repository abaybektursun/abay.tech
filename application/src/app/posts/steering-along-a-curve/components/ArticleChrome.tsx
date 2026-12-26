"use client";

import { useEffect, useState } from "react";
import { motion, useScroll, useSpring } from "framer-motion";

export interface TocItem {
  id: string;
  number: string;
  label: string;
}

export function ReadingProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 34,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2px] bg-[#243B6B] origin-left z-50 pointer-events-none"
      style={{ scaleX }}
    />
  );
}

export function FloatingSectionRail({ items }: { items: readonly TocItem[] }) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? "");

  useEffect(() => {
    const els = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);

    if (els.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-18% 0px -65% 0px", threshold: 0 }
    );

    for (const el of els) observer.observe(el);
    return () => observer.disconnect();
  }, [items]);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <aside
      aria-label="Article sections"
      className="hidden xl:block fixed top-32 left-[max(24px,calc(50%-620px))] w-[156px] z-20"
    >
      <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#9E9A91] mb-3 pl-3">
        Contents
      </div>
      <nav className="relative border-l border-[#EAE6DE]">
        {items.map((item) => {
          const active = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollTo(item.id)}
              className={`group relative w-full text-left py-[6px] pl-3 pr-2 flex items-baseline gap-2 text-[12px] leading-snug transition-colors ${
                active ? "text-[#141413] font-medium" : "text-[#8A867E] hover:text-[#383633]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="hx-rail-indicator"
                  transition={{ type: "spring", stiffness: 360, damping: 32 }}
                  className="absolute left-[-1px] top-[5px] bottom-[5px] w-[2px] rounded-full bg-[#243B6B]"
                />
              )}
              <span
                className={`hx-mono text-[10px] transition-colors ${
                  active ? "text-[#243B6B] font-semibold" : "text-[#B0ACA3] group-hover:text-[#75726B]"
                }`}
              >
                {item.number}
              </span>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
