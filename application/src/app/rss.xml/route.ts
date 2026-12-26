import { getPosts } from '@/lib/posts-data'
import { SITE } from '@/config/site'

const SITE_URL = SITE.url

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export async function GET() {
  const posts = await getPosts()

  const items = posts
    .map((post) => {
      const link = `${SITE_URL}/posts/${post.slug}`
      const pubDate = post.date ? new Date(`${post.date}T00:00:00Z`).toUTCString() : ''
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <description>${escapeXml(post.subtitle || '')}</description>${pubDate ? `\n      <pubDate>${pubDate}</pubDate>` : ''}
    </item>`
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Abay Bektursun — abay.tech</title>
    <link>${SITE_URL}</link>
    <description>Empirical essays on machine learning, frontier models, and systems by Abay Bektursun.</description>
    <language>en-us</language>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  })
}
