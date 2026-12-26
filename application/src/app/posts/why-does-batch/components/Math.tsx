'use client'

import katex from 'katex'
import 'katex/dist/katex.min.css'

export function M({
  expr,
  block = false,
  className = '',
}: {
  expr: string
  block?: boolean
  className?: string
}) {
  const html = katex.renderToString(expr, {
    displayMode: block,
    throwOnError: false,
    output: 'html',
  })

  if (block) {
    return (
      <div
        className={`my-5 overflow-x-auto rounded-xl bg-[#F7F7F5] px-5 py-4 text-center text-[#0A0A09] ${className}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    )
  }

  return (
    <span
      className={`text-[#0A0A09] ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
