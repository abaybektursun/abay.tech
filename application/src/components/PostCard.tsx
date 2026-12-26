import Link from 'next/link';
import DiffuseImage from '@/components/DiffuseImage';
import type { Post } from '@/lib/posts-types';
import { formatDate } from '@/lib/posts-types';
import { provenanceLabel } from '@/lib/ai-provenance';

export default function PostCard({ post }: { post: Post }) {
  return (
    <Link href={`/posts/${post.slug}`} className="block">
      <article className="group -mx-4 px-4 py-4 rounded-xl transition-colors duration-200 hover:bg-[#F7F7F5]">
        {post.image && (
          <div className="relative mb-5 aspect-[2.1/1] w-full overflow-hidden rounded-xl bg-[#F7F7F5] ring-1 ring-black/[0.06]">
            <DiffuseImage
              src={post.image}
              alt={post.title}
              fill
              sizes="(max-width: 768px) 100vw, 660px"
              imgClassName="object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.02]"
            />
          </div>
        )}
        <div className="space-y-2">
          <h2 className="font-display font-medium text-[21px] sm:text-[22px] tracking-[-0.02em] leading-[1.24] text-neutral-950">
            {post.title}
          </h2>
          {post.subtitle && (
            <p className="text-[15px] leading-[1.64] text-[#575652]">
              {post.subtitle}
            </p>
          )}
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 font-mono text-[12px] text-[#666560] tabular-nums">
            <time dateTime={post.date}>{formatDate(post.date)}</time>
            {post.ai && (
              <>
                <span aria-hidden className="select-none text-[#A3A29C]">
                  ·
                </span>
                <span>
                  <span className="sr-only">AI use: </span>
                  {provenanceLabel(post.ai)}
                </span>
              </>
            )}
          </p>
        </div>
      </article>
    </Link>
  );
}
