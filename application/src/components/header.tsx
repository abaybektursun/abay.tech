// src/components/header.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import Container from '@/components/container';
import { SITE } from '@/config/site';

export default function Header() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href === '/projects') {
      return (
        pathname === '/projects' ||
        pathname.startsWith('/projects/') ||
        pathname.startsWith('/apps') ||
        pathname.startsWith('/posts') ||
        pathname.startsWith('/hyrox') ||
        pathname.startsWith('/personal') ||
        pathname.startsWith('/bucket-list')
      );
    }
    if (href === '/consulting') {
      return (
        pathname === '/consulting' ||
        pathname.startsWith('/consulting/') ||
        pathname.startsWith('/portfolio') ||
        pathname.startsWith('/testimonials')
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 h-16 sm:h-[72px] bg-white/90 backdrop-blur-md">
      <Container className="h-full">
        <nav
          aria-label="Primary"
          className="h-full flex items-center justify-between gap-6"
        >
          <Link
            href="/"
            className="font-display text-[15px] font-medium tracking-[-0.02em] text-neutral-950 hover:text-neutral-600 transition-colors whitespace-nowrap"
          >
            {SITE.name}
          </Link>

          <div className="flex items-center gap-4 sm:gap-8 py-2">
            {SITE.nav.map(({ href, label }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-0.5 text-[13.5px] transition-colors duration-200 whitespace-nowrap ${
                    active
                      ? 'text-neutral-950 font-medium tracking-[-0.005em]'
                      : 'text-[#666560] hover:text-neutral-950'
                  }`}
                >
                  {label}
                  {active && (
                    <motion.span
                      layoutId="nav-active-dot"
                      aria-hidden="true"
                      className="absolute left-1/2 -bottom-[5px] h-1 w-1 -translate-x-1/2 rounded-full bg-neutral-950"
                      transition={{
                        type: 'spring',
                        stiffness: 500,
                        damping: 38,
                      }}
                    />
                  )}
                </Link>
              );
            })}
          </div>
        </nav>
      </Container>
    </header>
  );
}
