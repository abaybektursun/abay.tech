"use client";

import type { ReactNode } from "react";

interface SectionProps {
  id: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export default function Section({ id, title, subtitle, children }: SectionProps) {
  return (
    <section id={id} className="mt-[3.1rem] scroll-mt-24">
      <h2 className="mb-[0.65rem] text-[22px] sm:text-[24px] font-semibold tracking-[-0.02em] leading-[1.32] text-neutral-950 text-balance">
        {title}
      </h2>
      {subtitle && (
        <p className="mb-6 text-[14px] leading-[1.5] text-[#676767]">{subtitle}</p>
      )}
      {children}
    </section>
  );
}
