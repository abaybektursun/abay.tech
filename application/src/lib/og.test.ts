import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import sharp from 'sharp'

const APP_DIR = path.join(process.cwd(), 'src/app')
const POSTS_DIR = path.join(APP_DIR, 'posts')
const PORTFOLIO_DIR = path.join(process.cwd(), 'src/_portfolio')
const PORTFOLIO_OG_DIR = path.join(process.cwd(), 'public/og/portfolio')

const OG_FILENAMES = ['opengraph-image.jpg', 'opengraph-image.png', 'opengraph-image.tsx']

function findPageDirs(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name.startsWith('_') || entry.name === 'api') continue
      findPageDirs(full, acc)
    } else if (entry.name === 'page.tsx') {
      acc.push(dir)
    }
  }
  return acc
}

describe('OpenGraph bespoke visual preview coverage', () => {
  it('requires every page.tsx route to have a sibling opengraph-image file', () => {
    const pageDirs = findPageDirs(APP_DIR)
    const missing = pageDirs
      .filter((dir) => !OG_FILENAMES.some((f) => fs.existsSync(path.join(dir, f))))
      .map((dir) => path.relative(APP_DIR, dir) || '/')

    expect(missing).toEqual([])
  })

  it('requires every post directory with index.mdx to have a static 1200x630 opengraph-image.jpg', async () => {
    const postDirs = fs
      .readdirSync(POSTS_DIR, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith('.') && !d.name.startsWith('['))
      .filter((d) => fs.existsSync(path.join(POSTS_DIR, d.name, 'index.mdx')))
      .map((d) => d.name)

    for (const slug of postDirs) {
      const imgPath = path.join(POSTS_DIR, slug, 'opengraph-image.jpg')
      expect(fs.existsSync(imgPath), `Missing ${slug}/opengraph-image.jpg`).toBe(true)
      const meta = await sharp(imgPath).metadata()
      expect(meta.width, `${slug} width`).toBe(1200)
      expect(meta.height, `${slug} height`).toBe(630)
    }
  })

  it('verifies all static opengraph-image.jpg route assets are exact 1200x630', async () => {
    const pageDirs = findPageDirs(APP_DIR)
    for (const dir of pageDirs) {
      const imgPath = path.join(dir, 'opengraph-image.jpg')
      if (!fs.existsSync(imgPath)) continue
      const rel = path.relative(APP_DIR, dir) || '/'
      const meta = await sharp(imgPath).metadata()
      expect(meta.width, `${rel} width`).toBe(1200)
      expect(meta.height, `${rel} height`).toBe(630)
    }
  })

  it('requires every portfolio markdown project to have a 1200x630 preview in public/og/portfolio', async () => {
    const slugs = fs
      .readdirSync(PORTFOLIO_DIR)
      .filter((f) => f.endsWith('.md'))
      .map((f) => f.replace(/\.md$/, ''))

    for (const slug of slugs) {
      const imgPath = path.join(PORTFOLIO_OG_DIR, `${slug}.jpg`)
      expect(fs.existsSync(imgPath), `Missing public/og/portfolio/${slug}.jpg`).toBe(true)
      const meta = await sharp(imgPath).metadata()
      expect(meta.width, `portfolio/${slug} width`).toBe(1200)
      expect(meta.height, `portfolio/${slug} height`).toBe(630)
    }
  })
})
