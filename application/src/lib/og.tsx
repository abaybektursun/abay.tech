import 'server-only'
import type { Metadata } from 'next'
import { readFile } from 'fs/promises'
import path from 'path'
import matter from 'gray-matter'
import { SITE } from '@/config/site'

export const OG_SIZE = { width: 1200, height: 630 }
export const OG_CONTENT_TYPE = 'image/jpeg'

export type PostMeta = {
  slug: string
  title: string
  subtitle?: string
  date?: string
}

export async function readPostFrontmatter(slug: string): Promise<PostMeta> {
  const file = path.join(process.cwd(), 'src/app/posts', slug, 'index.mdx')
  const raw = await readFile(file, 'utf8')
  const { data } = matter(raw)
  return {
    slug,
    title: data.title ?? slug,
    subtitle: data.subtitle ?? '',
    date: data.date ?? '',
  }
}

export async function buildPostMetadata(slug: string): Promise<Metadata> {
  const meta = await readPostFrontmatter(slug)
  const description = meta.subtitle || `An essay by ${SITE.name}.`
  const url = `/posts/${slug}`
  return {
    title: meta.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: meta.title,
      description,
      url,
      type: 'article',
      publishedTime: meta.date || undefined,
      authors: [SITE.name],
      siteName: SITE.domain,
    },
    twitter: {
      card: 'summary_large_image',
      title: meta.title,
      description,
      creator: SITE.twitter,
    },
  }
}
