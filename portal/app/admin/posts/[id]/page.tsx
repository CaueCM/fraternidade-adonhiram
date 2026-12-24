import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { PostForm } from "@/components/post-form";
import { db } from "@/lib/db";
import { postMedia, posts } from "@/lib/db/schema";
import { uploadPrefix } from "@/lib/media";
import { usesBlob } from "@/lib/storage";
import { canEditPost, canPublish, writableEntities } from "@/lib/access";
import { requireViewer } from "@/lib/session";
import { deletePost } from "../actions";

export default async function EditarPostPage({ params }: PageProps<"/admin/posts/[id]">) {
  const { id } = await params;
  const v = await requireViewer();
  const [p] = await db.select().from(posts).where(eq(posts.id, id));
  if (!p || !canEditPost(v, p)) notFound();
  const media = await db
    .select({ id: postMedia.id, kind: postMedia.kind, pathname: postMedia.pathname, name: postMedia.name, contentType: postMedia.contentType, size: postMedia.size, caption: postMedia.caption })
    .from(postMedia)
    .where(eq(postMedia.postId, p.id))
    .orderBy(asc(postMedia.position));
  const entities = writableEntities(v);
  if (!entities.includes(p.entity)) entities.unshift(p.entity);

  return (
    <>
      <h1 className="serif" style={{ fontSize: 28, marginTop: 0 }}>
        Editar post
      </h1>
      <PostForm post={p} entities={entities} publishable={entities.filter((e) => canPublish(v, e))}
        media={media}
        uploadPrefix={uploadPrefix(v.id)}
        storage={usesBlob ? "blob" : "local"}
      />
      <form action={deletePost} style={{ marginTop: 32 }}>
        <input type="hidden" name="id" value={p.id} />
        <button type="submit" className="btn sec sm" style={{ color: "var(--danger)" }}>
          Excluir este post
        </button>
      </form>
    </>
  );
}
