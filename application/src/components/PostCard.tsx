import Link from 'next/link';
import type { StaticImageData } from 'next/image';
import DiffuseImage from '@/components/DiffuseImage';
import Live3DPlate from '@/components/live-3d/Live3DPlate';
import type { AiProvenance } from '@/lib/ai-provenance';
import { provenanceLabel } from '@/lib/ai-provenance';
import { getLive3DPlateId } from '@/lib/live-3d-registry';
import { formatDate } from '@/lib/posts-types';

export interface PostCardItem {
  slug: string;
  title: string;
  subtitle?: string;
  date?: string;
  image?: string | StaticImageData;
  ai?: AiProvenance;
}

export default function PostCard({
  post,
  href,
}: {
  post: PostCardItem;
  href?: string;
}) {
  const live3DPlateId = getLive3DPlateId(post.slug);

  return (
    <Link href={href ?? `/posts/${post.slug}`} className="block">
      <article className="group -mx-4 px-5 sm:px-6 py-7 rounded-2xl transition-colors duration-200 hover:bg-[#F7F7F5]">
        {post.image && (
          <div className="relative mb-5 aspect-[2.1/1] w-full overflow-hidden rounded-xl bg-white ring-1 ring-black/[0.06]">
            {live3DPlateId ? (
              <Live3DPlate
                plateId={live3DPlateId}
                src={post.image}
                alt={post.title}
                sizes="(max-width: 768px) 100vw, 640px"
                imgClassName="object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.02]"
              />
            ) : (
              <DiffuseImage
                src={post.image}
                alt={post.title}
                fill
                placeholderBg={null}
                sizes="(max-width: 768px) 100vw, 640px"
                imgClassName="object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.02]"
              />
            )}
          </div>
        )}
        <div className="space-y-2.5">
          <h2 className="font-medium text-[20px] sm:text-[21px] tracking-[-0.02em] leading-[1.26] text-neutral-950">
            {post.title}
          </h2>
          {post.subtitle && (
            <p className="text-[15px] leading-[1.64] text-[#575652]">{post.subtitle}</p>
          )}
          {(post.date || post.ai) && (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 font-mono text-[12px] text-[#666560] tabular-nums">
              {post.date && <time dateTime={post.date}>{formatDate(post.date)}</time>}
              {post.date && post.ai && (
                <span aria-hidden className="select-none text-[#A3A29C]">
                  &middot;
                </span>
              )}
              {post.ai && (
                <span>
                  <span className="sr-only">AI use: </span>
                  {provenanceLabel(post.ai)}
                </span>
              )}
            </p>
          )}
        </div>
      </article>
    </Link>
  );
}
