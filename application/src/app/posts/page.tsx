import { Metadata } from 'next';
import type { StaticImageData } from 'next/image';
import Container from '@/components/container';
import { AnimatedSection } from '@/components/AnimatedPageWrapper';
import { getPosts } from '@/lib/posts-data';
import { buildSeriesTree, type Post, type SeriesNode } from '@/lib/posts-types';
import PostCard from '@/components/PostCard';
import SeriesStackCard from '@/components/SeriesStackCard';
import { SITE } from '@/config/site';
import steeringBanner from './steering-along-a-curve/opengraph-image.jpg';
import inklingBanner from './post-training-inkling-2-mini/opengraph-image.jpg';

const POST_BANNERS: Record<string, StaticImageData> = {
  'steering-along-a-curve': steeringBanner,
  'post-training-inkling-2-mini': inklingBanner,
};

export const metadata: Metadata = {
  title: 'Posts',
  description:
    'Empirical studies and essays on frontier model internals, training dynamics, and ML systems.',
  alternates: { canonical: '/posts' },
  openGraph: {
    title: `Writing — ${SITE.domain}`,
    description:
      'Empirical studies and essays on frontier model internals, training dynamics, and ML systems.',
    url: '/posts',
    siteName: SITE.domain,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `Writing — ${SITE.domain}`,
    description:
      'Empirical studies and essays on frontier model internals, training dynamics, and ML systems.',
    creator: SITE.twitter,
  },
};

type FeedItem =
  | { kind: 'post'; date: string; post: Post }
  | { kind: 'series'; date: string; node: SeriesNode };

export default async function PostsPage() {
  const posts = await getPosts();
  const { topLevel, standalone } = buildSeriesTree(posts);

  const feed: FeedItem[] = [];
  for (const p of standalone) feed.push({ kind: 'post', date: p.date, post: p });
  for (const n of topLevel) feed.push({ kind: 'series', date: n.latestDate, node: n });
  feed.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <Container>
      <AnimatedSection className="max-w-2xl mx-auto px-4 pb-16" variant="softFadeUp">
        <div className="divide-y divide-black/[0.06]">
          {feed.map((item) => (
            <div key={item.kind === 'post' ? item.post.slug : item.node.id}>
              {item.kind === 'post' ? (
                <PostCard
                  post={{
                    ...item.post,
                    image: item.post.image ?? POST_BANNERS[item.post.slug],
                  }}
                />
              ) : (
                <SeriesStackCard node={item.node} />
              )}
            </div>
          ))}
        </div>
      </AnimatedSection>
    </Container>
  );
}
