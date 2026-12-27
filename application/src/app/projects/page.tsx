import type { Metadata } from 'next';
import Link from 'next/link';
import Container from '@/components/container';
import DiffuseImage from '@/components/DiffuseImage';
import ClawddyAscii from '@/app/apps/ClawddyAscii';
import steeringPlate from '@/app/posts/steering-along-a-curve/opengraph-image.jpg';
import hyroxPlate from '@/app/hyrox/opengraph-image.jpg';
import fuelosIconImg from '../../../public/images/fuelos-icon.png';
import { SITE } from '@/config/site';

export const metadata: Metadata = {
  title: 'Projects',
  description:
    'AI & ML research, shipped applications, and writing and studies beyond tech by Abay Bektursun.',
  alternates: { canonical: '/projects' },
  openGraph: {
    title: `Projects — ${SITE.domain}`,
    description:
      'AI & ML research, shipped applications, and writing and studies beyond tech by Abay Bektursun.',
    url: '/projects',
    siteName: SITE.domain,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `Projects — ${SITE.domain}`,
    description:
      'AI & ML research, shipped applications, and writing and studies beyond tech by Abay Bektursun.',
    creator: SITE.twitter,
  },
};

const SECTIONS = [
  {
    id: 'research' as const,
    title: 'AI & ML Research',
    description: 'Mechanistic interpretability, training dynamics, and model autopsies.',
    href: '/posts',
  },
  {
    id: 'apps' as const,
    title: 'Apps',
    description: 'Native macOS, iOS, and web software built outside research.',
    href: '/apps',
  },
  {
    id: 'personal' as const,
    title: 'Beyond Tech',
    description: 'Writing, athletics, data studies, and life outside engineering.',
    href: '/personal',
  },
];

function SectionVisual({ id }: { id: 'research' | 'apps' | 'personal' }) {
  if (id === 'apps') {
    return (
      <div className="absolute inset-0 flex items-center justify-center gap-[8%] bg-[#F7F7F5]">
        <div className="relative w-[27%] aspect-square overflow-hidden rounded-[22%] shadow-[0_10px_24px_-8px_rgba(120,70,10,0.28)]">
          <DiffuseImage src={fuelosIconImg} alt="" fill priority sizes="160px" imgClassName="object-cover" />
        </div>
        <div className="w-[36%] aspect-square">
          <ClawddyAscii />
        </div>
      </div>
    );
  }

  return (
    <DiffuseImage
      src={id === 'research' ? steeringPlate : hyroxPlate}
      alt=""
      fill
      priority
      sizes="(max-width: 768px) 100vw, 290px"
      imgClassName="object-cover transition-transform duration-700 ease-smooth group-hover:scale-[1.04]"
    />
  );
}

export default function ProjectsPage() {
  return (
    <Container>
      <div className="pt-2 md:pt-6 pb-20">
        <header className="max-w-[560px] mb-12 animate-fade-up">
          <h1 className="font-display font-medium text-[34px] sm:text-[42px] leading-[1.06] tracking-[-0.03em] text-neutral-950">
            Projects
          </h1>
        </header>

        <div
          className="grid grid-cols-1 md:grid-cols-3 gap-7 animate-fade-up"
          style={{ animationDelay: '60ms' }}
        >
          {SECTIONS.map((section) => (
            <Link key={section.id} href={section.href} className="group block">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#F7F7F5] ring-1 ring-black/[0.06]">
                <div className="absolute inset-0 transition-transform duration-700 ease-smooth group-hover:scale-[1.03]">
                  <SectionVisual id={section.id} />
                </div>
              </div>
              <h2 className="mt-4 font-display font-medium text-[20px] tracking-[-0.02em] text-neutral-950 group-hover:text-neutral-700 transition-colors">
                {section.title}
              </h2>
              <p className="mt-1.5 text-[14.5px] leading-[1.6] text-[#575652]">
                {section.description}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </Container>
  );
}
