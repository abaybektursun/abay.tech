import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import Container from "@/components/container";
import Comments from "@/components/comments";
import { cn } from "@/lib/utils";

/**
 * Unified editorial primitives for long-form essays, research notes, and case studies.
 * Locked flush-left to the Master 960px Container Spine (`660px` prose measure;
 * bleed figures expand cleanly rightward to the full `896px` track).
 * Newsreader (optical serif) + IBM Plex Sans + IBM Plex Mono. Zero horizontal rules.
 */

export function EditorialArticle({
  children,
  backHref = "/projects",
  backLabel = "Projects",
  showComments = true,
  width = "reading",
  className,
}: {
  children: ReactNode;
  backHref?: string | null;
  backLabel?: string;
  showComments?: boolean;
  width?: "reading" | "wide";
  className?: string;
}) {
  return (
    <Container>
      <article
        className={cn(
          "pt-2 md:pt-6 pb-16 text-[#2E2E2B] antialiased animate-fade-up",
          width === "wide" ? "max-w-[896px]" : "max-w-[896px]",
          className
        )}
      >
        <div className={width === "wide" ? "max-w-[896px]" : "max-w-[660px]"}>
          {backHref && (
            <div className="mb-8">
              <Link
                href={backHref}
                className="inline-flex items-center gap-1.5 text-[13px] text-[#666560] hover:text-neutral-950 transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{backLabel}</span>
              </Link>
            </div>
          )}
        </div>

        {children}

        {showComments && (
          <div className="mt-24 max-w-[660px]">
            <Comments />
          </div>
        )}
      </article>
    </Container>
  );
}

export function EditorialHeader({
  eyebrow,
  title,
  deck,
  meta,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  deck?: ReactNode;
  meta?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("mb-12 max-w-[660px]", className)}>
      {eyebrow && (
        <div className="mb-3.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#666560]">
          {eyebrow}
        </div>
      )}
      <h1 className="font-display font-medium text-[34px] sm:text-[46px] tracking-[-0.03em] leading-[1.06] text-neutral-950 text-balance">
        {title}
      </h1>
      {deck && (
        <p className="mt-5 text-[16.5px] sm:text-[17.5px] leading-[1.64] text-[#575652] max-w-[56ch]">
          {deck}
        </p>
      )}
      {meta && (
        <div className="mt-4 font-mono text-[12px] text-[#666560] tabular-nums">
          {meta}
        </div>
      )}
    </header>
  );
}

export function EditorialSection({
  number,
  eyebrow,
  title,
  children,
  className,
}: {
  number?: string;
  eyebrow?: string;
  title?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("mt-20", className)}>
      <div className="max-w-[660px]">
        {(number || eyebrow) && (
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#666560]">
            {number && <span className="font-medium text-neutral-950">{number}</span>}
            {number && eyebrow && (
              <span className="text-[#B8B7B2]" aria-hidden="true">
                /
              </span>
            )}
            {eyebrow && <span>{eyebrow}</span>}
          </div>
        )}
        {title && (
          <h2 className="mt-3 font-display font-medium text-[24px] sm:text-[28px] tracking-[-0.025em] leading-[1.16] text-neutral-950 text-balance">
            {title}
          </h2>
        )}
      </div>
      {children}
    </section>
  );
}

export function EditorialProse({
  items,
  className,
}: {
  items: readonly string[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mt-5 max-w-[660px] space-y-4 text-[16px] leading-[1.7] tracking-[-0.004em] text-[#2E2E2B]",
        className
      )}
    >
      {items.map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}
    </div>
  );
}

export interface EditorialStatItem {
  stat: string;
  headline: string;
  body: string;
}

function formatStatGlyphs(stat: string) {
  if (!stat.includes("→")) return stat;
  const parts = stat.split("→");
  return (
    <>
      {parts[0].trim()}
      <span className="font-sans text-[0.68em] font-medium mx-1.5 align-[0.05em] text-[#7A7974]">
        →
      </span>
      {parts[1].trim()}
    </>
  );
}

export function EditorialStatList({
  eyebrow,
  items,
  closing,
  className,
}: {
  eyebrow?: string;
  items: readonly EditorialStatItem[];
  closing?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("mb-16 max-w-[660px]", className)}>
      {eyebrow && (
        <div className="mb-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[#666560]">
          {eyebrow}
        </div>
      )}
      <div className="rounded-2xl bg-[#F7F7F5] p-6 sm:p-7">
        <ul className="space-y-8">
          {items.map((item, i) => (
            <li
              key={i}
              className="grid grid-cols-1 sm:grid-cols-[148px_1fr] gap-x-6 gap-y-2 items-start"
            >
              <div className="font-display font-display-numerals font-medium text-[32px] sm:text-[36px] leading-none tracking-[-0.03em] text-neutral-950 whitespace-nowrap sm:pt-0.5">
                {formatStatGlyphs(item.stat)}
              </div>
              <div className="min-w-0">
                <h3 className="text-[15.5px] font-medium tracking-[-0.012em] leading-[1.38] text-neutral-950">
                  {item.headline}
                </h3>
                <p className="mt-1.5 text-[14.5px] leading-[1.66] text-[#575652]">
                  {item.body}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      {closing && (
        <p className="mt-6 max-w-[660px] text-[15.5px] leading-[1.68] text-[#575652]">
          {closing}
        </p>
      )}
    </section>
  );
}

export function EditorialFrame({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl bg-white ring-1 ring-black/[0.06] overflow-hidden",
        className
      )}
    >
      {children}
    </div>
  );
}

export function EditorialFigure({
  number,
  caption,
  bleed = false,
  children,
  className,
}: {
  number: string;
  caption: ReactNode;
  bleed?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <figure
      className={cn(
        "my-10",
        bleed ? "max-w-[896px]" : "max-w-[660px]",
        className
      )}
    >
      {children}
      <figcaption className="mt-3.5 max-w-[660px] flex items-baseline gap-3 text-[13px] leading-[1.58] text-[#575652]">
        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#666560] shrink-0 tabular-nums">
          {number}
        </span>
        <span>{caption}</span>
      </figcaption>
    </figure>
  );
}

export function EditorialCallout({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <blockquote
      className={cn(
        "my-9 max-w-[660px] rounded-2xl bg-[#F7F7F5] px-7 py-6 font-display font-normal text-[19px] sm:text-[21px] leading-[1.45] tracking-[-0.018em] text-neutral-950",
        className
      )}
    >
      {children}
    </blockquote>
  );
}
