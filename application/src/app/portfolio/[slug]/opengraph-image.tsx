import { readFile } from 'fs/promises'
import path from 'path'
import { OG_SIZE, OG_CONTENT_TYPE } from '@/lib/og'

export const runtime = 'nodejs'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE
export const alt = 'Portfolio Case Study — abay.tech'

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const safeSlug = /^[a-zA-Z0-9._-]+$/.test(slug) ? slug : ''
  const portfolioDir = path.join(process.cwd(), 'public/og/portfolio')

  let bytes: Buffer
  try {
    if (!safeSlug) throw new Error('invalid slug')
    bytes = await readFile(path.join(portfolioDir, `${safeSlug}.jpg`))
  } catch {
    bytes = await readFile(path.join(process.cwd(), 'src/app/portfolio/opengraph-image.jpg'))
  }

  return new Response(new Uint8Array(bytes), {
    headers: {
      'Content-Type': OG_CONTENT_TYPE,
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  })
}
