import type { Metadata } from 'next';
import type { StaticImageData } from 'next/image';
import Container from '@/components/container';
import { AnimatedSection } from '@/components/AnimatedPageWrapper';
import PostCard, { type PostCardItem } from '@/components/PostCard';
import { PERSONAL_PROJECTS } from '@/lib/personal-data';
import { SITE } from '@/config/site';
import hyroxBanner from '@/app/hyrox/opengraph-image.jpg';

const PERSONAL_BANNERS: Record<string, StaticImageData> = {
  hyrox: hyroxBanner,
};

export const metadata: Metadata = {
  title: 'Beyond Tech',
  description: 'Writing, athletics, data studies, and projects outside tech by Abay Bektursun.',
  alternates: { canonical: '/personal' },
  openGraph: {
    title: `Beyond Tech — ${SITE.domain}`,
    description: 'Writing, athletics, data studies, and projects outside tech by Abay Bektursun.',
    url: '/personal',
    siteName: SITE.domain,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `Beyond Tech — ${SITE.domain}`,
    description: 'Writing, athletics, data studies, and projects outside tech by Abay Bektursun.',
    creator: SITE.twitter,
  },
};

export default function PersonalPage() {
  const items: (PostCardItem & { href: string })[] = [...PERSONAL_PROJECTS]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((p) => ({ ...p, image: PERSONAL_BANNERS[p.slug], href: `/${p.slug}` }));

  return (
    <Container>
      <AnimatedSection className="max-w-2xl mx-auto px-4 pb-16" variant="softFadeUp">
        <div className="divide-y divide-black/[0.06]">
          {items.map((item) => (
            <div key={item.slug}>
              <PostCard post={item} href={item.href} />
            </div>
          ))}
        </div>
      </AnimatedSection>
    </Container>
  );
}
