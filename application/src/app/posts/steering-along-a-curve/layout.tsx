import type { Metadata } from 'next'
import { Newsreader, JetBrains_Mono } from 'next/font/google'
import { buildPostMetadata } from '@/lib/og'

const newsreader = Newsreader({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-hx-serif',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-hx-mono',
  display: 'swap',
})

export async function generateMetadata(): Promise<Metadata> {
  return buildPostMetadata('steering-along-a-curve')
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${newsreader.variable} ${jetbrainsMono.variable}`}>
      {children}
    </div>
  )
}
