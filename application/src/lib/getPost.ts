// src/lib/getPost.ts
import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { Post } from "@/interfaces";

export function getPostSlugs(dir_path: string): string[] {
  const postsDirectory = path.join(process.cwd(), dir_path);
  if (!fs.existsSync(postsDirectory)) return [];
  return fs.readdirSync(postsDirectory).filter((f) => f.endsWith(".md"));
}

export function getAllPosts(dir_path: string, fields: string[] = []): Post[] {
  const slugs = getPostSlugs(dir_path);
  return slugs
    .map((slug) => getPostBySlug(slug, dir_path, fields))
    .filter((post): post is Post => post !== null);
}

export function getPostBySlug(slug: string, dir_path: string, fields: string[] = []): Post | null {
  const postsDirectory = path.resolve(process.cwd(), dir_path);
  const realSlug = slug.replace(/\.md$/, "");

  // Reject path traversal attempts
  if (!/^[a-zA-Z0-9._-]+$/.test(realSlug)) {
    return null;
  }

  const fullPath = path.resolve(postsDirectory, `${realSlug}.md`);
  if (!fullPath.startsWith(postsDirectory + path.sep) || !fs.existsSync(fullPath)) {
    return null;
  }

  const fileContents = fs.readFileSync(fullPath, "utf8");
  const { data, content } = matter(fileContents);

  const post: Post = {
    slug: realSlug,
    content,
  };

  fields.forEach((field) => {
    if (field === "content") post.content = content;
    if (field === "date") post.date = data.date ? new Date(data.date) : undefined;
    if (field === "title") post.title = data.title;
    if (field === "excerpt") post.excerpt = data.excerpt;
    if (field === "image") post.image = data.image;
    if (field === "video") post.video = data.video;
  });

  return post;
}
