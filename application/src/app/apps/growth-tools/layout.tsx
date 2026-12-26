import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Growth Tools',
  description: 'Interactive self-reflection companions grounded in proven frameworks — Needs Assessment, Integrity Alignment, and Open World Mode.',
  alternates: { canonical: '/apps/growth-tools' },
  openGraph: {
    title: 'Growth Tools — abay.tech',
    description: 'Interactive self-reflection companions grounded in proven frameworks — Needs Assessment, Integrity Alignment, and Open World Mode.',
    url: '/apps/growth-tools',
    siteName: 'abay.tech',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Growth Tools — abay.tech',
    description: 'Interactive self-reflection companions grounded in proven frameworks — Needs Assessment, Integrity Alignment, and Open World Mode.',
    creator: '@abaybektursun',
  },
}

export default function GrowthToolsLayout({ children }: { children: React.ReactNode }) {
  return children
}
