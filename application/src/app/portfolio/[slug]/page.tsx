import { notFound } from "next/navigation";
import { EditorialArticle, EditorialHeader } from "@/components/editorial";
import distanceToNow from "@/lib/dateRelative";
import { getAllPosts, getPostBySlug } from "@/lib/getPost";
import markdownToHtml from "@/lib/markdownToHtml";
import { SITE } from "@/config/site";

type Props = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPostBySlug(slug, "src/_portfolio", [
    "slug",
    "title",
    "excerpt",
    "date",
    "content",
  ]);

  if (!post) {
    return notFound();
  }

  const content = await markdownToHtml(post.content || "");

  return (
    <EditorialArticle backHref="/consulting" backLabel="Consulting">
      <EditorialHeader
        eyebrow="Case Study"
        title={post.title}
        deck={post.excerpt}
        meta={post.date ? distanceToNow(new Date(post.date)) : undefined}
      />

      <div
        className="max-w-[660px] prose prose-neutral prose-headings:font-display prose-headings:font-medium prose-headings:tracking-[-0.025em] prose-a:text-neutral-950 prose-a:underline-offset-4 prose-img:rounded-xl prose-img:ring-1 prose-img:ring-black/[0.06]"
        dangerouslySetInnerHTML={{ __html: content }}
      />
    </EditorialArticle>
  );
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const post = getPostBySlug(slug, "src/_portfolio", ["title", "excerpt"]);
  if (!post) {
    return { title: "Project not found" };
  }
  const description =
    post.excerpt ||
    "Selected ML engineering and research case study by Abay Bektursun.";
  return {
    title: post.title || slug,
    description,
    alternates: { canonical: `/portfolio/${slug}` },
    openGraph: {
      title: post.title || slug,
      description,
      url: `/portfolio/${slug}`,
      siteName: SITE.domain,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: post.title || slug,
      description,
      creator: SITE.twitter,
    },
  };
}

export async function generateStaticParams() {
  const posts = getAllPosts("src/_portfolio", ["slug"]);

  return posts.map((post) => ({
    slug: post.slug,
  }));
}
