import { PostForm } from "@/components/post-form";
import { canPublish, writableEntities } from "@/lib/access";
import { requireViewer } from "@/lib/session";

export default async function NovoPostPage() {
  const v = await requireViewer();
  const entities = writableEntities(v);
  return (
    <>
      <h1 className="serif" style={{ fontSize: 28, marginTop: 0 }}>
        Novo post
      </h1>
      <PostForm entities={entities} publishable={entities.filter((e) => canPublish(v, e))} />
    </>
  );
}
