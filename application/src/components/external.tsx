// src/components/external.tsx
import Link from 'next/link';
import type { ReactNode } from 'react';
import { BookOpen, FileText, Github, Instagram, Linkedin, ListChecks, Mail, Youtube } from 'lucide-react';

const iconClass = 'text-[#8A8984] group-hover:text-neutral-950 transition-colors';
const lucide = { size: 14, strokeWidth: 1.6, 'aria-hidden': true, className: iconClass } as const;

/* The X logo as a filled 13px glyph (Lucide's X is a close cross). */
const xGlyph = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={`h-[13px] w-[13px] ${iconClass}`}>
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const LINKS: readonly { href: string; label: string; icon: ReactNode; internal?: boolean }[] = [
  { href: 'https://linkedin.com/in/abay', label: 'LinkedIn', icon: <Linkedin {...lucide} /> },
  { href: 'https://github.com/abaybektursun/', label: 'GitHub', icon: <Github {...lucide} /> },
  { href: '/resume.pdf', label: 'Resume', icon: <FileText {...lucide} /> },
  { href: 'https://x.com/Abaybektursun', label: 'X', icon: xGlyph },
  { href: 'mailto:villas.cautery-0j@icloud.com', label: 'Email', icon: <Mail {...lucide} /> },
  {
    href: 'https://www.youtube.com/watch?v=EcrXY_7tCuk&list=PL7cxuyZiS5_hGw91DN_d5kTtHy-jSvsh2',
    label: 'YouTube',
    icon: <Youtube {...lucide} />,
  },
  { href: 'https://www.instagram.com/abaybtx', label: 'Instagram', icon: <Instagram {...lucide} /> },
  {
    href: 'https://www.goodreads.com/user/show/69651448-abay-bektursun',
    label: 'Books',
    icon: <BookOpen {...lucide} />,
  },
  { href: '/bucket-list', label: 'Bucket List', icon: <ListChecks {...lucide} />, internal: true },
];

const linkClass =
  'group inline-flex items-center gap-1.5 text-[13px] font-normal text-[#666560] hover:text-neutral-950 transition-colors duration-200';

export function ExternalLinks() {
  return (
    <nav aria-label="Elsewhere" className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
      {LINKS.map(({ href, label, icon, internal }) =>
        internal ? (
          <Link key={label} href={href} className={linkClass}>
            {icon}
            <span>{label}</span>
          </Link>
        ) : (
          <a key={label} href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {icon}
            <span>{label}</span>
          </a>
        ),
      )}
    </nav>
  );
}
