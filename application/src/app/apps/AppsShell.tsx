'use client';

import { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence } from 'framer-motion';
import { SessionProvider } from 'next-auth/react';
import { AuthButton } from '@/components/auth/auth-button';
import { Toaster } from '@/components/ui/sonner';
import '@/styles/ai-chat.css';

export function AppsShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isInApp = pathname !== '/apps';

  if (isInApp) {
    return (
      <SessionProvider>
        <div className="-my-8 md:-my-12 h-viewport ai-chat">
          <div className="fixed top-4 right-5 z-50">
            <AuthButton />
          </div>
          <AnimatePresence mode="wait">
            {children}
          </AnimatePresence>
          <Toaster />
        </div>
      </SessionProvider>
    );
  }

  // Keep the /apps showcase directory clean (no stray Sign In button)
  return <>{children}</>;
}
