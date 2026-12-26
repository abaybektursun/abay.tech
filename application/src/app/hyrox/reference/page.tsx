import type { Metadata } from 'next'
import Link from 'next/link'
import { PostEyebrowWithProvenance } from '@/components/ui/ai-provenance'
import { PERSONAL_PROJECTS } from '@/lib/personal-data'
import built from '../built.json'

// The reference page of the HYROX article: every table and the method. Built by the same publish.py.
const project = PERSONAL_PROJECTS.find((p) => p.slug === 'hyrox')!
const { title, description, css, html } = built.reference
const url = '/hyrox/reference'
const MONTH = new Date(project.date).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: 'article', authors: ['Abay Bektursun'], siteName: 'abay.tech' },
  twitter: { card: 'summary_large_image', title, description },
}

export default function HyroxReferencePage() {
  return (
    <div className="max-w-[600px] mx-auto px-5 pt-6 pb-16">
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <PostEyebrowWithProvenance ai={project.ai!} className="mb-3">
        Reference page &middot; {MONTH}
      </PostEyebrowWithProvenance>
      <p className="mb-6 text-[15px] leading-relaxed text-zinc-500">
        This is the reference page of{' '}
        <Link href="/hyrox" className="underline decoration-zinc-300 hover:text-zinc-700">
          the article with charts
        </Link>
        : every table and the method. It says &ldquo;transitions&rdquo; where the article says &ldquo;Roxzone&rdquo;.
      </p>
      <div className="hx" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  )
}
