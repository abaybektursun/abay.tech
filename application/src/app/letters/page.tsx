// src/app/letters/page.tsx
import { Image as ImageIcon } from 'lucide-react';
import Link from "next/link";
import Container from "@/components/container";
import DiffuseImage from "@/components/DiffuseImage";
import { PortfolioGrid } from "@/components/PortfolioGrid";
import distanceToNow from "@/lib/dateRelative";
import { getAllPosts } from "@/lib/getPost";
import VideoBackground from '@/components/video';

interface ProjectPost {
  slug: string;
  title: string;
  excerpt: string;
  date?: Date;
  image?: string;
  video?: string;
}

export default async function LettersPage() {
  const allPosts = getAllPosts("src/app/letters/_content", [
    "slug",
    "title",
    "excerpt",
    "date",
    "image",
    "video",
  ]) as ProjectPost[];

  return (
    <Container>
      <div className="pt-2 md:pt-6 space-y-10 animate-fade-up">
        <header className="max-w-[60ch]">
          <h1 className="font-display font-medium text-[34px] sm:text-[42px] leading-[1.06] tracking-[-0.03em] text-neutral-950">
            Letters
          </h1>
        </header>

        {allPosts.length ? (
          <div className="relative -mx-4 px-4">
            <PortfolioGrid>
              {allPosts.map((post) => (
                <Link
                  key={post.slug}
                  href={`/letters/${post.slug}`}
                  className="group block h-full"
                >
                  <div className="relative mb-4 bg-[#F7F7F5] rounded-xl overflow-hidden aspect-video ring-1 ring-black/[0.05]">
                    {post.video ? (
                      <VideoBackground
                        src={post.video}
                        className="w-full h-full"
                        priority={true}
                      />
                    ) : post.image ? (
                      <DiffuseImage
                        src={post.image}
                        alt={post.title}
                        fill
                        sizes="(max-width: 640px) 288px, 320px"
                        priority={false}
                        imgClassName="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-neutral-300">
                        <ImageIcon className="w-8 h-8" />
                      </div>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="font-display font-medium text-[20px] leading-[1.22] tracking-[-0.02em] text-neutral-950 group-hover:text-neutral-600 transition-colors">
                      {post.title}
                    </h2>
                    <p className="text-[13.5px] leading-[1.6] text-[#575652] line-clamp-2">
                      {post.excerpt}
                    </p>
                    {post.date && (
                      <time className="block font-mono text-[11px] text-[#666560]">
                        {distanceToNow(new Date(post.date))}
                      </time>
                    )}
                  </div>
                </Link>
              ))}
            </PortfolioGrid>
          </div>
        ) : (
          <p className="text-[#666560] text-sm">No letters posted yet.</p>
        )}
      </div>
    </Container>
  );
}
