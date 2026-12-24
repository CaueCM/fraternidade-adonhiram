import Link from "next/link";
import { desc, eq, inArray, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { members, posts } from "@/lib/db/schema";
import { canEditPost, canPublish } from "@/lib/access";
import { ENTITY_IDS, type EntityId } from "@/lib/entities";
import { EntityBadge, VisBadge, formatDate } from "@/components/post-bits";
import { requireViewer } from "@/lib/session";

const OK: Record<string, string> = {
  rascunho: "Rascunho salvo.",
  revisao: "Enviado para revisão.",
  publicado: "Post publicado.",
  excluido: "Post excluído.",
};
const STATUS: Record<string, string> = { rascunho: "Rascunho", revisao: "Em revisão", publicado: "Publicado" };

export default async function AdminPostsPage({ searchParams }: PageProps<"/admin/posts">) {
  const v = await requireViewer();
  const ok = (await searchParams).ok;
  const adminOf: EntityId[] = ENTITY_IDS.filter((e) => canPublish(v, e));

  const rows = await db
    .select({ post: posts, authorName: members.name })
    .from(posts)
    .innerJoin(members, eq(members.id, posts.authorId))
    .where(adminOf.length ? or(inArray(posts.entity, adminOf), eq(posts.authorId, v.id)) : eq(posts.authorId, v.id))
    .orderBy(desc(posts.updatedAt))
    .limit(200);

  const pending = rows.filter((r) => r.post.status === "revisao" && adminOf.includes(r.post.entity));

  return (
    <>
      <div className="section-head" style={{ marginBottom: 16 }}>
        <h1 className="serif" style={{ fontSize: 28, margin: 0 }}>
          {adminOf.length ? "Posts" : "Meus posts"}
        </h1>
        <Link className="btn pri sm" href="/admin/posts/novo">
          Novo post
        </Link>
      </div>
      {typeof ok === "string" && OK[ok] && <div className="flash ok">{OK[ok]}</div>}
      {pending.length > 0 && (
        <div className="notice" style={{ marginBottom: 16 }}>
          <strong>{pending.length}</strong> {pending.length > 1 ? "posts aguardando" : "post aguardando"} sua revisão.
        </div>
      )}
      {rows.length ? (
        <div className="table-wrap">
          <table className="cards">
            <thead>
              <tr>
                <th>Título</th>
                <th>Entidade</th>
                <th>Público</th>
                <th>Autor</th>
                <th>Situação</th>
                <th>Data</th>
                <th>
                  <span className="sr">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ post: p, authorName }) => (
                <tr key={p.id}>
                  <td data-label="Título">
                    <strong>{p.title}</strong>
                    <br />
                    <span className="muted" style={{ fontSize: 13 }}>
                      {p.category}
                    </span>
                  </td>
                  <td data-label="Entidade">
                    <EntityBadge entity={p.entity} />
                  </td>
                  <td data-label="Público">
                    <VisBadge entity={p.entity} visibility={p.visibility} />
                  </td>
                  <td data-label="Autor">{authorName}</td>
                  <td data-label="Situação">
                    <span className={`badge ${p.status === "publicado" ? "pub" : "off"}`}>{STATUS[p.status]}</span>
                  </td>
                  <td data-label="Data">{formatDate(p.publishedAt ?? p.updatedAt)}</td>
                  <td className="actions">
                    <span className="row-actions">
                      <Link className="lnk" href={`/blog/${p.slug}`}>
                        Ver
                      </Link>
                      {canEditPost(v, p) && (
                        <Link className="lnk" href={`/admin/posts/${p.id}`}>
                          Editar
                        </Link>
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty">Nenhum post ainda. Que tal escrever o primeiro?</p>
      )}
    </>
  );
}
