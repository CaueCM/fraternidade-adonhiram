import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { PostForm } from "@/components/post-form";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";
import { canEditPost, canPublish, writableEntities } from "@/lib/access";
import { requireViewer } from "@/lib/session";
import { deletePost } from "../actions";

export default async function EditarPostPage({ params }: PageProps<"/admin/posts/[id]">) {
  const { id } = await params;
  const v = await requireViewer();
  const [p] = await db.select().from(posts).where(eq(posts.id, id));
  if (!p || !canEditPost(v, p)) notFound();
  const entities = writableEntities(v);
  if (!entities.includes(p.entity)) entities.unshift(p.entity);

  return (
    <>
      <h1 className="serif" style={{ fontSize: 28, marginTop: 0 }}>
        Editar post
      </h1>
      <PostForm post={p} entities={entities} publishable={entities.filter((e) => canPublish(v, e))} />
      <form action={deletePost} style={{ marginTop: 32 }}>
        <input type="hidden" name="id" value={p.id} />
        <button type="submit" className="btn sec sm" style={{ color: "var(--danger)" }}>
          Excluir este post
        </button>
      </form>
    </>
  );
}
