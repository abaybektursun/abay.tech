import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { AppsShell } from './AppsShell'

export const metadata: Metadata = {
  title: 'Apps',
  description: 'Focused software for clarity, nutrition, and multi-agent engineering — Growth Tools, fuelOS, and Clawddy.',
  alternates: { canonical: '/apps' },
  openGraph: {
    title: 'Apps — abay.tech',
    description: 'Focused software for clarity, nutrition, and multi-agent engineering — Growth Tools, fuelOS, and Clawddy.',
    url: '/apps',
    siteName: 'abay.tech',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Apps — abay.tech',
    description: 'Focused software for clarity, nutrition, and multi-agent engineering — Growth Tools, fuelOS, and Clawddy.',
    creator: '@abaybektursun',
  },
}

export default function AppsLayout({ children }: { children: ReactNode }) {
  return <AppsShell>{children}</AppsShell>
}
