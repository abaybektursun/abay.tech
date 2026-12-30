import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Tab({
  selected,
  onSelect,
  children,
}: {
  selected: boolean
  onSelect: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      onClick={onSelect}
      className={cn(
        'flex flex-col justify-between border-b-2 pb-1.5 text-left text-[13.5px] leading-[1.4] transition-colors md:flex-row md:items-baseline md:gap-2',
        selected
          ? 'border-neutral-950 font-medium text-neutral-950'
          : 'border-transparent text-[#666560] hover:text-neutral-950'
      )}
    >
      {children}
    </button>
  )
}
