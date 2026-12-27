import type { MetadataRoute } from 'next'
import { getPosts } from '@/lib/posts-data'
import { getAllPosts } from '@/lib/getPost'
import { SITE } from '@/config/site'

const SITE_URL = SITE.url

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPosts()
  const portfolio = getAllPosts('src/_portfolio', ['slug', 'date'])

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/projects`, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${SITE_URL}/hyrox`, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${SITE_URL}/hyrox/reference`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/posts`, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${SITE_URL}/apps`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/personal`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/apps/growth-tools`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/consulting`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/testimonials`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/bucket-list`, changeFrequency: 'monthly', priority: 0.5 },
  ]

  const postRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${SITE_URL}/posts/${post.slug}`,
    lastModified: post.date ? new Date(`${post.date}T00:00:00`) : undefined,
    changeFrequency: 'monthly',
    priority: 0.85,
  }))

  const portfolioRoutes: MetadataRoute.Sitemap = portfolio.map((project) => ({
    url: `${SITE_URL}/portfolio/${project.slug}`,
    lastModified: project.date ? new Date(project.date) : undefined,
    changeFrequency: 'yearly',
    priority: 0.7,
  }))

  return [...staticRoutes, ...postRoutes, ...portfolioRoutes]
}
