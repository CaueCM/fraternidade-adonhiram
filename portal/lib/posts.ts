import "server-only";
import { and, asc, count, desc, sql, eq, lte, not, type SQL } from "drizzle-orm";
import { db } from "./db";
import { members, postMedia, posts } from "./db/schema";
import { readableWhere, type Viewer } from "./access";
import type { Category, EntityId } from "./entities";

type Filters = { category?: Category; entity?: EntityId; limit?: number };

/** Posts publicados que o leitor pode ver, mais quantos ficaram ocultos para ele. */
export async function listPublished(v: Viewer | null, f: Filters = {}) {
  const base: SQL[] = [eq(posts.status, "publicado"), lte(posts.publishedAt, new Date())];
  if (f.category) base.push(eq(posts.category, f.category));
  if (f.entity) base.push(eq(posts.entity, f.entity));
  const readable = readableWhere(v);

  const rows = await db
    .select({
      slug: posts.slug,
      title: posts.title,
      excerpt: posts.excerpt,
      category: posts.category,
      entity: posts.entity,
      visibility: posts.visibility,
      publishedAt: posts.publishedAt,
      coverUrl: posts.coverUrl,
      preview: sql<string>`substr(${posts.body}, 1, 400)`,
      authorName: members.name,
    })
    .from(posts)
    .innerJoin(members, eq(members.id, posts.authorId))
    .where(and(...base, readable))
    .orderBy(desc(posts.publishedAt))
    .limit(f.limit ?? 60);

  let hidden = 0;
  if (readable) {
    const [r] = await db
      .select({ n: count() })
      .from(posts)
      .where(and(...base, not(readable)));
    hidden = r.n;
  }
  return { rows, hidden };
}

export async function getPostBySlug(slug: string) {
  const [row] = await db
    .select({ post: posts, authorName: members.name })
    .from(posts)
    .innerJoin(members, eq(members.id, posts.authorId))
    .where(eq(posts.slug, slug))
    .limit(1);
  return row ?? null;
}

export function slugify(title: string): string {
  return (
    title
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "post"
  );
}

export async function uniqueSlug(title: string, exceptId?: string): Promise<string> {
  const base = slugify(title);
  for (let i = 0; i < 50; i++) {
    const s = i === 0 ? base : `${base}-${i + 1}`;
    const [hit] = await db.select({ id: posts.id }).from(posts).where(eq(posts.slug, s)).limit(1);
    if (!hit || hit.id === exceptId) return s;
  }
  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}

export async function getPostMedia(postId: string) {
  return db.select().from(postMedia).where(eq(postMedia.postId, postId)).orderBy(asc(postMedia.position));
}
