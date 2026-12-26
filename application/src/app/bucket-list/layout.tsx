import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Bucket List',
  description: 'Ironman, freediving records, open-source ML, and the adventures still ahead.',
  alternates: { canonical: '/bucket-list' },
  openGraph: {
    title: 'Bucket List — abay.tech',
    description: 'Ironman, freediving records, open-source ML, and the adventures still ahead.',
    url: '/bucket-list',
    siteName: 'abay.tech',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Bucket List — abay.tech',
    description: 'Ironman, freediving records, open-source ML, and the adventures still ahead.',
    creator: '@abaybektursun',
  },
}

export default function BucketListLayout({ children }: { children: React.ReactNode }) {
  return children
}
