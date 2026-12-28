'use client';

import { useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import Comments from '@/components/comments';
import { cn } from '@/lib/utils';
import { SITE } from '@/config/site';

/**
 * Unified article layout system for abay.tech — modeled on thinkingmachines.ai/blog/:
 * - Centered 660px prose column (max-w-[660px] mx-auto px-5)
 * - Centered header (710px max title, clean centered publish metadata)
 * - Exact vertical rhythm: 17px/1.64 body, 1.45rem paragraph spacing,
 *   3.1rem / 1.2rem H2 margins, 2.8rem / 1.05rem H3 margins, 1.8rem figure spacing
 * - Clean Citation + BibTeX blocks (#F3F3F2) with hover copy buttons
 * - Zero numbered eyebrows, zero decorative chrome
 */

export function EditorialArticle({
  children,
  showComments = true,
  citation,
  className,
}: {
  children: ReactNode;
  backHref?: string | null;
  backLabel?: string;
  showComments?: boolean;
  width?: 'reading' | 'wide';
  citation?: {
    slug: string;
    title: string;
    date: string;
    bibtexKey: string;
    author?: string;
  };
  className?: string;
}) {
  return (
    <div className="bg-white w-full overflow-x-clip">
      <article
        className={cn(
          'max-w-[702px] mx-auto px-[1.3rem] pt-6 sm:pt-10 pb-20 text-[16.5px] sm:text-[17px] leading-[1.64] text-[#282828] antialiased',
          className
        )}
      >
        {children}

        {citation && <EditorialCitation {...citation} />}

        {showComments && (
          <div className="mt-16 pt-8 border-t border-black/[0.08]">
            <Comments />
          </div>
        )}
      </article>
    </div>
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
    <header className={cn('text-center max-w-[710px] mx-auto mb-10 sm:mb-12', className)}>
      <h1 className="text-[30px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.14] text-neutral-950 text-balance">
        {title}
      </h1>
      {deck && (
        <p className="mt-4 text-[17px] sm:text-[18.5px] leading-[1.58] text-[#575652] max-w-[600px] mx-auto">
          {deck}
        </p>
      )}
      {(eyebrow || meta) && (
        <div className="mt-4 flex flex-col items-center gap-1.5 text-[14px] text-[#676767]">
          {eyebrow && <div>{eyebrow}</div>}
          {meta && <div className="font-mono text-[12.5px] text-[#676767] tabular-nums">{meta}</div>}
        </div>
      )}
    </header>
  );
}

export function EditorialSection({
  id,
  title,
  children,
  className,
}: {
  id?: string;
  number?: string;
  eyebrow?: string;
  title?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn('mt-[3.1rem] scroll-mt-24', className)}>
      {title && (
        <h2 className="mb-[1.2rem] text-[22px] sm:text-[24px] font-semibold tracking-[-0.02em] leading-[1.32] text-neutral-950 text-balance">
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

export function EditorialSubheading({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <h3
      className={cn(
        'mt-[2.4rem] mb-[0.95rem] text-[18px] sm:text-[19px] font-semibold tracking-[-0.015em] leading-[1.35] text-neutral-950',
        className
      )}
    >
      {children}
    </h3>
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
    <div className={cn('space-y-[1.45rem]', className)}>
      {items.map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}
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
  number?: string;
  caption?: ReactNode;
  bleed?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <figure
      className={cn(
        'my-[1.8rem]',
        bleed && 'md:-mx-12 lg:-mx-20',
        className
      )}
    >
      {children}
      {caption && (
        <figcaption
          className={cn(
            'mt-2.5 text-[13px] leading-[1.45] text-[#676767]',
            bleed && 'md:px-12 lg:px-20'
          )}
        >
          {number && <span className="font-medium text-neutral-950 mr-1.5">{number}.</span>}
          {caption}
        </figcaption>
      )}
    </figure>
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
        'rounded-xl border border-black/[0.08] bg-white overflow-hidden',
        className
      )}
    >
      {children}
    </div>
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
        'my-[1.6rem] ml-3 border-l-2 border-black/20 pl-5 py-0.5 text-[#504945]',
        className
      )}
    >
      {children}
    </blockquote>
  );
}

export function EditorialStatList({
  eyebrow,
  items,
  className,
}: {
  eyebrow?: string;
  items: readonly { label: string; value: string; note?: string }[];
  className?: string;
}) {
  return (
    <div className={cn('my-[1.8rem] overflow-x-auto', className)}>
      {eyebrow && (
        <div className="mb-2 text-[13px] font-medium text-[#676767]">{eyebrow}</div>
      )}
      <table className="w-full border-collapse text-left text-[13.5px] leading-[1.5]">
        <tbody className="divide-y divide-black/[0.07]">
          {items.map((item) => (
            <tr key={item.label}>
              <td className="py-2.5 pr-4 font-medium text-neutral-950 whitespace-nowrap">
                {item.label}
              </td>
              <td className="py-2.5 px-4 font-mono text-[13px] text-neutral-900 whitespace-nowrap tabular-nums">
                {item.value}
              </td>
              <td className="py-2.5 pl-4 text-[#676767]">{item.note ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CopyPre({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div className="group relative my-3">
      <pre className="overflow-x-auto rounded-[0.45rem] bg-[#F3F3F2] px-4 py-3.5 pr-11 font-mono text-[12.5px] leading-[1.6] text-[#504945] select-all">
        <code>{text}</code>
      </pre>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? 'Copied' : 'Copy citation'}
        className="absolute top-2.5 right-2.5 inline-flex items-center justify-center rounded-md p-1.5 text-[#676767] opacity-0 transition-all group-hover:opacity-100 focus:opacity-100 hover:bg-black/[0.06] hover:text-neutral-950"
      >
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}

/**
 * Thinking Machines-style Citation & BibTeX block at the end of every article.
 */
export function EditorialCitation({
  slug,
  title,
  date,
  bibtexKey,
  author = SITE.name,
}: {
  slug: string;
  title: string;
  date: string;
  bibtexKey: string;
  author?: string;
}) {
  const parsed = new Date(`${date}T00:00:00`);
  const year = isNaN(parsed.getTime()) ? date.slice(0, 4) : String(parsed.getFullYear());
  const monthYear = isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  const url = `${SITE.url}/posts/${slug}`;

  const plainCitation = `${author}, "${title}",\n${SITE.domain}, ${monthYear}.`;
  const bibtex = `@article{${bibtexKey},
  author = {${author}},
  title = {${title}},
  journal = {${SITE.domain}},
  year = {${year}},
  note = {${url}}
}`;

  return (
    <section id="citation" className="mt-[3.1rem] scroll-mt-24">
      <h2 className="mb-[1.2rem] text-[22px] sm:text-[24px] font-semibold tracking-[-0.02em] leading-[1.32] text-neutral-950">
        Citation
      </h2>
      <p className="mb-2 text-[15.5px] text-[#282828]">Please cite this work as:</p>
      <CopyPre text={plainCitation} />
      <p className="mt-5 mb-2 text-[15.5px] text-[#282828]">Or use the BibTeX citation:</p>
      <CopyPre text={bibtex} />
    </section>
  );
}
