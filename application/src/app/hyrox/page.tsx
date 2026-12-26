import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { PostEyebrowWithProvenance } from '@/components/ui/ai-provenance'
import { PERSONAL_PROJECTS } from '@/lib/personal-data'
import built from './built.json'
import Charts from './charts'

// The article is built by the HYROX study: its publish.py writes built.json and script.js into this folder.
// This route shows the article inside the layout of the site. The article's style is scoped to .hx.
const project = PERSONAL_PROJECTS.find((p) => p.slug === 'hyrox')!
const { description, css, html } = built.story
const url = '/hyrox'
const MONTH = new Date(project.date).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })

export const metadata: Metadata = {
  title: project.title,
  description,
  alternates: { canonical: url },
  openGraph: {
    title: project.title,
    description,
    url,
    type: 'article',
    publishedTime: project.date,
    authors: ['Abay Bektursun'],
    siteName: 'abay.tech',
  },
  twitter: { card: 'summary_large_image', title: project.title, description },
}

export default function HyroxPage() {
  return (
    <div className="max-w-[600px] mx-auto px-5 pt-6 pb-16">
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <Link
        href="/projects#personal"
        className="group mb-5 inline-flex items-center gap-1.5 text-[13px] text-[#666560] hover:text-neutral-950 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
        <span>Projects</span>
      </Link>
      <PostEyebrowWithProvenance ai={project.ai!} className="mb-3">
        Personal project &middot; {MONTH}
      </PostEyebrowWithProvenance>
      <div className="hx" dangerouslySetInnerHTML={{ __html: html }} />
      <Charts />
    </div>
  )
}
