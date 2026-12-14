import { getCollection, type CollectionEntry } from "astro:content";
export type Post = CollectionEntry<"posts">;
export async function getPosts() {
  const published = await getCollection("posts", ({ data }) => data.publish);
  return published.sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id),
  );
}
export const postUrl = (post: Post) => "/blog/" + post.id + "/";
export const isoDate = (post: Post) => post.data.date.toISOString().slice(0, 10);
