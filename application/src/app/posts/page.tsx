import { Metadata } from 'next';
import Container from '@/components/container';
import { getPosts } from '@/lib/posts-data';
import { buildSeriesTree, type Post, type SeriesNode } from '@/lib/posts-types';
import PostCard from '@/components/PostCard';
import SeriesStackCard from '@/components/SeriesStackCard';
import { SITE } from '@/config/site';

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
      <div className="max-w-[660px] pt-2 md:pt-6">
        <header className="pb-10 animate-fade-up">
          <h1 className="font-display font-medium text-[34px] sm:text-[42px] tracking-[-0.03em] leading-[1.06] text-neutral-950">
            Writing
          </h1>
          <p className="mt-3 text-[15.5px] leading-[1.68] text-[#575652]">
            Empirical notes on frontier models, training dynamics, and systems.
          </p>
        </header>

        <div className="space-y-6 animate-fade-up" style={{ animationDelay: '60ms' }}>
          {feed.map((item) => (
            <div key={item.kind === 'post' ? item.post.slug : item.node.id}>
              {item.kind === 'post' ? (
                <PostCard post={item.post} />
              ) : (
                <SeriesStackCard node={item.node} />
              )}
            </div>
          ))}
        </div>
      </div>
    </Container>
  );
}
