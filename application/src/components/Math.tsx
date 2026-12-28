'use client';

import { Fragment } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

export function M({
  expr,
  block = false,
  className = '',
}: {
  expr: string;
  block?: boolean;
  className?: string;
}) {
  const html = katex.renderToString(expr, {
    displayMode: block,
    throwOnError: false,
    output: 'html',
  });

  if (block) {
    return (
      <div
        className={`my-[1.6rem] overflow-x-auto py-1 text-center text-neutral-950 ${className}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <span
      className={`text-neutral-950 ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/** Renders inline $latex$ via KaTeX and `token` spans as clean monospace chips. */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(\$[^$]+\$|`[^`]+`)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
          return <M key={i} expr={part.slice(1, -1)} />;
        }
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          return (
            <code
              key={i}
              className="mx-[1px] inline-block rounded bg-[#F3F3F2] px-1.5 py-[1px] font-mono text-[0.86em] leading-snug text-neutral-950 ring-1 ring-black/[0.06] whitespace-pre"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}
