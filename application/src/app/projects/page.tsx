import type { Metadata } from 'next';
import Link from 'next/link';
import type { StaticImageData } from 'next/image';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import Container from '@/components/container';
import DiffuseImage from '@/components/DiffuseImage';
import { getPosts } from '@/lib/posts-data';
import { buildSeriesTree, formatDateShort, type Post } from '@/lib/posts-types';
import { APPS, type AppItem } from '@/lib/apps-data';
import { PERSONAL_PROJECTS } from '@/lib/personal-data';
import { SITE } from '@/config/site';

import steeringPlate from '../posts/steering-along-a-curve/opengraph-image.jpg';
import batchNormPlate from '../posts/why-does-batch/opengraph-image.jpg';
import hyroxPlate from '../hyrox/opengraph-image.jpg';
import growthSphereImg from '../apps/growth-tools/opengraph-image.jpg';
import fuelosIconImg from '../../../public/images/fuelos-icon.png';
import ClawddyAscii from '../apps/ClawddyAscii';

export const metadata: Metadata = {
  title: 'Projects',
  description:
    'Empirical machine learning research alongside shipped applications and independent data studies by Abay Bektursun.',
  alternates: { canonical: '/projects' },
  openGraph: {
    title: `Projects — ${SITE.domain}`,
    description:
      'Empirical machine learning research alongside shipped applications and independent data studies by Abay Bektursun.',
    url: '/projects',
    siteName: SITE.domain,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `Projects — ${SITE.domain}`,
    description:
      'Empirical machine learning research alongside shipped applications and independent data studies by Abay Bektursun.',
    creator: SITE.twitter,
  },
};

const FLAGSHIP_META: Record<
  string,
  { domain: string; plate: StaticImageData; finding: string; metric: string }
> = {
  'steering-along-a-curve': {
    domain: 'Mechanistic Interp',
    plate: steeringPlate,
    finding:
      'An 84-parameter affine map in Qwen3-4B’s 6D helical subspace restores counting control, 4× out of domain.',
    metric: '84 params · 4× OOD',
  },
};

const AUTOPSY_PR_TAG: Record<string, string> = {
  'pr-1420-model-autopsy': 'PR #1420',
  'pr-1105-model-autopsy': 'PR #1105',
  'pr-1019-model-autopsy': 'PR #1019',
};

const APP_PLATFORM: Record<string, string> = {
  clawddy: 'macOS',
  fuelos: 'iOS',
  'growth-tools': 'Web',
};

const APP_SHORT_TAGLINE: Record<string, string> = {
  clawddy: 'Terminal workspace',
  fuelos: 'AI nutrition tracker',
  'growth-tools': 'Personal frameworks',
};

const ORDERED_APPS = [...APPS].sort((a, b) => Number(b.year) - Number(a.year));

function formatMonthDay(date: string): string {
  if (!date) return '';
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function AppIconWell({ id, title }: { id: string; title: string }) {
  if (id === 'clawddy') {
    return (
      <div
        aria-hidden="true"
        className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[11px] bg-[#FAF9F6] ring-1 ring-black/[0.08] shadow-[0_2px_6px_-2px_rgba(10,10,9,0.08)]"
      >
        <div className="h-[34px] w-[58px] shrink-0">
          <ClawddyAscii />
        </div>
      </div>
    );
  }

  if (id === 'fuelos') {
    return (
      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[11px] bg-[#FFF8F1] ring-1 ring-black/[0.08] shadow-[0_2px_6px_-2px_rgba(249,115,22,0.22)]">
        <DiffuseImage
          src={fuelosIconImg}
          alt={title}
          fill
          priority
          sizes="44px"
          imgClassName="object-cover"
        />
      </div>
    );
  }

  return (
    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[11px] bg-[#F7F7F5] ring-1 ring-black/[0.08] shadow-[0_2px_6px_-2px_rgba(100,90,180,0.16)]">
      <DiffuseImage
        src={growthSphereImg}
        alt={title}
        fill
        priority
        sizes="44px"
        imgClassName="object-cover object-[50%_42%] scale-[1.55]"
      />
    </div>
  );
}

function CompactAppCard({ app }: { app: AppItem }) {
  const cardClass =
    'group flex items-center gap-3.5 rounded-2xl bg-white p-3 ring-1 ring-black/[0.06] shadow-[0_1px_2px_rgba(10,10,9,0.03),0_4px_12px_-6px_rgba(10,10,9,0.06)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[1px] hover:ring-black/[0.12] hover:shadow-[0_4px_12px_rgba(10,10,9,0.04),0_12px_24px_-10px_rgba(10,10,9,0.1)]';

  const body = (
    <>
      <AppIconWell id={app.id} title={app.title} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <h3 className="font-display text-[15.5px] font-medium tracking-[-0.015em] text-neutral-950 truncate">
            {app.title}
          </h3>
          <span className="font-mono text-[10.5px] text-[#666560] shrink-0">
            {APP_PLATFORM[app.id] ?? app.stack[0]}
          </span>
        </div>
        <p className="mt-0.5 text-[12.5px] leading-[1.35] text-[#575652] truncate">
          {APP_SHORT_TAGLINE[app.id] ?? app.tagline}
        </p>
      </div>
      {app.external ? (
        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#A3A29C] transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-neutral-950" />
      ) : (
        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#A3A29C] transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-neutral-950" />
      )}
    </>
  );

  if (app.external) {
    return (
      <a
        href={app.href}
        target="_blank"
        rel="noopener noreferrer"
        className={cardClass}
      >
        {body}
      </a>
    );
  }

  return (
    <Link href={app.href} className={cardClass}>
      {body}
    </Link>
  );
}

function FlagshipResearchCard({ post, priority }: { post: Post; priority?: boolean }) {
  const meta = FLAGSHIP_META[post.slug];
  if (!meta) return null;

  return (
    <Link
      href={`/posts/${post.slug}`}
      className="group block rounded-2xl bg-white p-4 sm:p-[18px] ring-1 ring-black/[0.06] shadow-[0_1px_2px_rgba(10,10,9,0.03),0_8px_20px_-14px_rgba(10,10,9,0.08)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[1.5px] hover:ring-black/[0.12] hover:shadow-[0_4px_12px_rgba(10,10,9,0.04),0_16px_32px_-14px_rgba(10,10,9,0.12)]"
    >
      <article className="flex flex-col sm:flex-row gap-4 sm:gap-5 items-start sm:items-center">
        <div className="relative w-full sm:w-[168px] aspect-[16/10] shrink-0 overflow-hidden rounded-xl bg-[#F7F7F5] ring-1 ring-black/[0.05]">
          <DiffuseImage
            src={meta.plate}
            alt={post.title}
            fill
            priority={priority}
            loading="eager"
            sizes="(max-width: 640px) 100vw, 168px"
            imgClassName="object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#666560] tabular-nums">
            {meta.domain} · {formatDateShort(post.date)}
          </div>
          <h3 className="mt-1.5 font-display text-[20px] font-medium leading-[1.22] tracking-[-0.02em] text-neutral-950">
            {post.title}
          </h3>
          <p className="mt-1.5 text-[14px] leading-[1.58] text-[#575652] text-pretty">
            {meta.finding}
          </p>
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="inline-flex items-center rounded-md bg-[#F7F7F5] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#3B3A37] tabular-nums">
              {meta.metric}
            </span>
            <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#666560] transition-colors group-hover:text-neutral-950">
              <span>Read</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}

export default async function ProjectsPage() {
  const posts = await getPosts();
  const { topLevel, standalone } = buildSeriesTree(posts);

  const flagshipPosts = standalone.filter((p) => p.slug in FLAGSHIP_META);
  const earlierPosts = standalone.filter((p) => !(p.slug in FLAGSHIP_META));
  const pgolfSeries = topLevel.find((n) => n.id === 'parameter-golf');
  const autopsySeries = pgolfSeries?.subSeries.find((s) => s.id === 'model-autopsy');

  const personalProjects = [...PERSONAL_PROJECTS].sort((a, b) =>
    b.date.localeCompare(a.date)
  );
  const primaryPersonal = personalProjects[0];
  const morePersonal = personalProjects.slice(1);

  return (
    <Container>
      <div className="pt-2 md:pt-6 pb-14">
        <header className="max-w-[580px] mb-10 animate-fade-up">
          <h1 className="font-display font-medium text-[34px] sm:text-[42px] leading-[1.06] tracking-[-0.03em] text-neutral-950">
            Projects
          </h1>
          <p className="mt-4 text-[16px] leading-[1.68] text-[#575652] text-balance">
            Empirical machine learning research alongside shipped applications and independent data
            studies.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_292px] gap-10 items-start">
          {/* LEFT MAINLINE — AI & ML RESEARCH (PRIMARY FOCUS) */}
          <section id="research" className="min-w-0 animate-fade-up">
            <div className="flex items-baseline justify-between">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.13em] text-[#666560] tabular-nums">
                AI &amp; ML Research · {posts.length}
              </h2>
            </div>

            {/* Flagship 2026 Specimen Cards */}
            <div className="mt-4 space-y-4">
              {flagshipPosts.map((post, idx) => (
                <FlagshipResearchCard key={post.slug} post={post} priority={idx === 0} />
              ))}
            </div>

            {/* Parameter Golf Open Publication Dossier */}
            {pgolfSeries && (
              <div className="mt-4 rounded-2xl bg-[#F7F7F5]/90 p-5 sm:p-6 ring-1 ring-black/[0.05]">
                <div className="min-w-0">
                  <div className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#666560] tabular-nums">
                    Series · {pgolfSeries.totalCount} essays · Mar–Apr 2026
                  </div>
                  <h3 className="mt-1 font-display text-[20px] font-medium tracking-[-0.02em] leading-[1.22] text-neutral-950">
                    {pgolfSeries.meta.label}
                  </h3>
                  <p className="mt-1 text-[14px] leading-[1.55] text-[#575652]">
                    {pgolfSeries.meta.blurb}
                  </p>
                </div>

                {/* Direct competition essays */}
                <ul className="mt-4 space-y-0.5">
                  {pgolfSeries.directPosts.map((post) => (
                    <li key={post.slug}>
                      <Link
                        href={`/posts/${post.slug}`}
                        className="group -mx-3 flex items-baseline justify-between gap-4 rounded-xl px-3 py-2 transition-all duration-200 hover:bg-white hover:shadow-[0_1px_3px_rgba(10,10,9,0.04)]"
                      >
                        <span className="text-[14.5px] font-medium leading-snug text-neutral-900 group-hover:text-neutral-950">
                          {post.title}
                        </span>
                        <span className="shrink-0 font-mono text-[11.5px] text-[#7A7974] group-hover:text-neutral-950 transition-colors tabular-nums">
                          {formatMonthDay(post.date)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>

                {/* Nested Model Autopsies elevated inner card */}
                {autopsySeries && autopsySeries.directPosts.length > 0 && (
                  <div className="mt-4 rounded-xl bg-white p-4 ring-1 ring-black/[0.05] shadow-[0_1px_2px_rgba(10,10,9,0.025)]">
                    <div className="font-mono text-[10.5px] uppercase tracking-[0.13em] text-[#666560] tabular-nums">
                      {autopsySeries.meta.label} · {autopsySeries.directPosts.length}
                    </div>
                    <ul className="mt-2 space-y-0.5">
                      {autopsySeries.directPosts.map((post) => (
                        <li key={post.slug}>
                          <Link
                            href={`/posts/${post.slug}`}
                            className="group -mx-2.5 flex items-baseline justify-between gap-3 rounded-lg px-2.5 py-1.5 transition-colors duration-200 hover:bg-[#F7F7F5]"
                          >
                            <span className="min-w-0 text-[14px] font-medium leading-snug text-neutral-900 group-hover:text-neutral-950">
                              <span>{post.title}</span>
                              {AUTOPSY_PR_TAG[post.slug] && (
                                <span className="ml-2 font-mono text-[11px] font-normal text-[#8A8984]">
                                  {AUTOPSY_PR_TAG[post.slug]}
                                </span>
                              )}
                            </span>
                            <span className="shrink-0 font-mono text-[11.5px] text-[#7A7974] group-hover:text-neutral-950 transition-colors tabular-nums">
                              {formatMonthDay(post.date)}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Earlier Foundation Anchor */}
            {earlierPosts.length > 0 && (
              <div className="mt-4 space-y-3">
                {earlierPosts.map((post) => (
                  <Link
                    key={post.slug}
                    href={`/posts/${post.slug}`}
                    className="group flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-black/[0.06] shadow-[0_1px_2px_rgba(10,10,9,0.025)] transition-all duration-200 hover:-translate-y-[1px] hover:ring-black/[0.11] hover:shadow-[0_4px_12px_-6px_rgba(10,10,9,0.08)]"
                  >
                    <div className="relative h-[62px] w-[104px] shrink-0 overflow-hidden rounded-xl bg-[#F7F7F5] ring-1 ring-black/[0.05]">
                      <DiffuseImage
                        src={batchNormPlate}
                        alt={post.title}
                        fill
                        sizes="104px"
                        imgClassName="object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#666560] tabular-nums">
                        Interactive · {formatDateShort(post.date)}
                      </div>
                      <h3 className="mt-1 font-display text-[16.5px] font-medium leading-snug tracking-[-0.015em] text-neutral-950">
                        {post.title}
                      </h3>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#A3A29C] transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-neutral-950" />
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* RIGHT STICKY COMPANION RAIL — APPLICATIONS & PERSONAL (SEPARATE) */}
          <aside
            aria-label="Applications and Personal Projects"
            className="space-y-9 lg:sticky lg:top-24 animate-fade-up"
            style={{ animationDelay: '70ms' }}
          >
            {/* Applications */}
            <section id="apps">
              <div className="flex items-baseline justify-between">
                <h2 className="font-mono text-[11px] uppercase tracking-[0.13em] text-[#666560]">
                  Applications
                </h2>
                <Link
                  href="/apps"
                  className="group inline-flex items-center gap-1 text-[12.5px] text-[#666560] transition-colors hover:text-neutral-950"
                >
                  <span>Showcase</span>
                  <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>

              <div className="mt-3.5 space-y-2.5">
                {ORDERED_APPS.map((app) => (
                  <CompactAppCard key={app.id} app={app} />
                ))}
              </div>
            </section>

            {/* Personal Projects */}
            <section id="personal">
              <div className="flex items-baseline justify-between">
                <h2 className="font-mono text-[11px] uppercase tracking-[0.13em] text-[#666560]">
                  Personal
                </h2>
              </div>

              {primaryPersonal && (
                <Link
                  href={`/${primaryPersonal.slug}`}
                  className="group mt-3.5 block overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.07] shadow-[0_1px_2px_rgba(10,10,9,0.03),0_8px_20px_-12px_rgba(10,10,9,0.08)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[1.5px] hover:ring-black/[0.13] hover:shadow-[0_6px_16px_rgba(10,10,9,0.05),0_18px_32px_-14px_rgba(10,10,9,0.12)]"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F7F7F5]">
                    <DiffuseImage
                      src={hyroxPlate}
                      alt={primaryPersonal.title}
                      fill
                      priority
                      loading="eager"
                      sizes="(max-width: 1024px) 100vw, 276px"
                      imgClassName="object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-4">
                    <div className="font-mono text-[10.5px] uppercase tracking-[0.11em] text-[#666560] tabular-nums">
                      Data Study · 722K Races
                    </div>
                    <h3 className="mt-1.5 font-display text-[16.5px] font-medium leading-[1.28] tracking-[-0.018em] text-neutral-950 [text-wrap:pretty]">
                      {primaryPersonal.title}
                    </h3>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="font-mono text-[11.5px] text-[#7A7974] tabular-nums">
                        {formatDateShort(primaryPersonal.date)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#575652] transition-colors group-hover:text-neutral-950">
                        <span>Explore</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              )}

              {morePersonal.length > 0 && (
                <div className="mt-2.5 space-y-2">
                  {morePersonal.map((project) => (
                    <Link
                      key={project.slug}
                      href={`/${project.slug}`}
                      className="group flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 ring-1 ring-black/[0.06] shadow-[0_1px_2px_rgba(10,10,9,0.025)] transition-all duration-200 hover:-translate-y-[1px] hover:ring-black/[0.12] hover:shadow-[0_4px_10px_-6px_rgba(10,10,9,0.08)]"
                    >
                      <span className="text-[14px] font-medium text-neutral-950 truncate">
                        {project.title}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#8A8984] transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-neutral-950" />
                    </Link>
                  ))}
                </div>
              )}

              <Link
                href="/bucket-list"
                className="group mt-2.5 flex items-center justify-between rounded-2xl bg-white px-4 py-3 ring-1 ring-black/[0.06] shadow-[0_1px_2px_rgba(10,10,9,0.025)] transition-all duration-200 hover:-translate-y-[1px] hover:ring-black/[0.12] hover:shadow-[0_4px_10px_-6px_rgba(10,10,9,0.08)]"
              >
                <span className="text-[14px] font-medium text-neutral-950">Bucket List</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#8A8984] transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-neutral-950" />
              </Link>
            </section>
          </aside>
        </div>
      </div>
    </Container>
  );
}
