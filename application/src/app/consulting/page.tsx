import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Container from "@/components/container";
import DiffuseImage from "@/components/DiffuseImage";
import Live3DPlate from "@/components/live-3d/Live3DPlate";
import AutoScrollReviews from "@/components/AutoScrollTestimonials";
import { getAllPosts } from "@/lib/getPost";
import { getLive3DPlateId } from "@/lib/live-3d-registry";
import { reviews } from "@/data/testimonials";
import { SITE } from "@/config/site";
import type { StaticImageData } from "next/image";
import cardiovascularPlate from "../../../public/og/portfolio/cardiovascular.jpg";
import chartPlate from "../../../public/og/portfolio/chart_comprehension.jpg";
import copyPlate from "../../../public/og/portfolio/copy_consulting.jpg";

export const metadata: Metadata = {
  title: "Consulting",
  description:
    "Applied computer vision, ML research direction, and production AI systems for startups and university labs.",
  alternates: { canonical: "/consulting" },
  openGraph: {
    title: `Consulting — ${SITE.domain}`,
    description:
      "Applied computer vision, ML research direction, and production AI systems for startups and university labs.",
    url: "/consulting",
    siteName: SITE.domain,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `Consulting — ${SITE.domain}`,
    description:
      "Applied computer vision, ML research direction, and production AI systems for startups and university labs.",
    creator: SITE.twitter,
  },
};

interface ProjectPost {
  slug: string;
  title: string;
  excerpt: string;
}

const CASE_STUDY_META: Record<
  string,
  { domain: string; plate: StaticImageData; summary: string }
> = {
  cardiovascular: {
    domain: "Computer Vision · Medical",
    plate: cardiovascularPlate,
    summary:
      "Cuff-less blood pressure, PPG, and heart-rate inference deployed on-device using only an iPhone front camera.",
  },
  chart_comprehension: {
    domain: "Multimodal ML · Finance",
    plate: chartPlate,
    summary:
      "Unified vision-language model reconstructing complex financial charts and tables for institutional analysts.",
  },
  copy_consulting: {
    domain: "LLM Systems · Advisory",
    plate: copyPlate,
    summary:
      "Long-horizon context conditioning and evaluation architecture for generating high-stakes persuasive scripts.",
  },
};

export default async function ConsultingPage() {
  const allPosts = getAllPosts("src/_portfolio", [
    "slug",
    "title",
    "excerpt",
  ]) as ProjectPost[];

  return (
    <Container>
      <div className="pt-2 md:pt-6 space-y-20 animate-fade-up">
        <header className="max-w-[640px] space-y-5">
          <h1 className="font-display font-medium text-[34px] sm:text-[42px] tracking-[-0.03em] leading-[1.06] text-neutral-950">
            Consulting
          </h1>
          <p className="text-[16px] text-[#3B3A37] leading-[1.7]">
            I help startups ship production AI systems and provide technical direction to
            research teams at institutions like Cambridge and Columbia University — solving
            hard ML problems and getting teams unstuck.
          </p>
          <div className="pt-1">
            <a
              href="https://calendar.app.google/uCtVm1dzyCeoEBCz9"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1.5 text-[14px] font-medium text-neutral-950 underline decoration-black/25 underline-offset-4 hover:decoration-neutral-950 transition-colors"
            >
              <span>Let&apos;s discuss your AI challenges</span>
              <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </div>
        </header>

        {/* Case Studies */}
        <section className="space-y-6">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#666560]">
            Case Studies
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {allPosts.map((post, index) => {
              const meta = CASE_STUDY_META[post.slug];
              const live3DPlateId = getLive3DPlateId(post.slug);
              const image = {
                src: meta?.plate || cardiovascularPlate,
                alt: post.title,
                priority: index === 0,
                sizes: "(max-width: 768px) 100vw, 285px",
                imgClassName:
                  "object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]",
              };
              return (
                <Link
                  key={post.slug}
                  href={`/portfolio/${post.slug}`}
                  className="group flex flex-col h-full"
                >
                  <div className="relative mb-4 bg-[#F7F7F5] rounded-xl ring-1 ring-black/[0.06] overflow-hidden aspect-[16/10]">
                    {live3DPlateId ? (
                      <Live3DPlate plateId={live3DPlateId} {...image} />
                    ) : (
                      <DiffuseImage {...image} fill loading="eager" />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col">
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#666560]">
                      {meta?.domain || "Case Study"}
                    </span>
                    <h3 className="mt-2 font-display font-medium text-[19.5px] tracking-[-0.02em] leading-[1.22] md:min-h-[3lh] text-neutral-950 group-hover:text-neutral-600 transition-colors">
                      {post.title}
                    </h3>
                    <p className="mt-2 text-[14px] leading-[1.6] text-[#575652]">
                      {meta?.summary || post.excerpt}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Testimonials */}
        <section id="testimonials" className="space-y-6">
          <div className="flex items-baseline justify-between">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#666560]">
              Testimonials
            </h2>
            <Link
              href="/testimonials"
              className="group inline-flex items-center gap-1 text-[13px] text-[#666560] hover:text-neutral-950 transition-colors"
            >
              <span>Read all</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>

          <AutoScrollReviews reviews={reviews} />
        </section>
      </div>
    </Container>
  );
}
