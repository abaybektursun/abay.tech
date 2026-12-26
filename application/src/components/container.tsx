// src/components/container.tsx
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type ContainerProps = {
  children: ReactNode;
  className?: string;
};

/**
 * Single master container (`960px` outer, `896px` inner on >=640px).
 * Every route and section aligns to this shared left edge.
 */
export default function Container({ children, className }: ContainerProps) {
  return (
    <div className={cn('max-w-[960px] mx-auto px-5 sm:px-8', className)}>
      {children}
    </div>
  );
}
