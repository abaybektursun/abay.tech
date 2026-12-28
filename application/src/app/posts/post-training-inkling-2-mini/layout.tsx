import type { Metadata } from 'next'
import { STIX_Two_Text } from 'next/font/google'
import { buildPostMetadata } from '@/lib/og'

const stixMath = STIX_Two_Text({
  subsets: ['latin'],
  weight: ['400', '600'],
  style: ['normal', 'italic'],
  variable: '--font-stix-math',
  display: 'swap',
})

export async function generateMetadata(): Promise<Metadata> {
  return buildPostMetadata('post-training-inkling-2-mini')
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={stixMath.variable}>{children}</div>
}
