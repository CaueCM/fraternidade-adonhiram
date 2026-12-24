import Link from "next/link";
import { notFound } from "next/navigation";
import { EntityBadge, Prose, VisBadge, formatDate } from "@/components/post-bits";
import { Icon } from "@/components/icon";
import { canEditPost, canRead } from "@/lib/access";
import { visibilityLabel } from "@/lib/entities";
import { getPostBySlug } from "@/lib/posts";
import { getViewer } from "@/lib/session";

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const v = await getViewer();
  const row = await getPostBySlug(slug);
  if (!row) notFound();
  const { post: p, authorName } = row;

  // Rascunhos e posts em revisão só aparecem para quem pode editá-los.
  const published = p.status === "publicado" && p.publishedAt && p.publishedAt <= new Date();
  if (!published && !canEditPost(v, p)) notFound();

  if (!canRead(v, p)) {
    return (
      <div className="login">
        <div className="panel">
          <div className="in">
            <span className="ico gold">
              <Icon name="lock" size={22} />
            </span>
            <h1 className="serif" style={{ fontSize: 22 }}>
              Conteúdo restrito
            </h1>
            <p className="muted" style={{ margin: 0 }}>
              Visível para: <strong>{visibilityLabel(p.entity, p.visibility)}</strong>.
            </p>
            {!v && (
              <Link className="btn pri" href="/entrar">
                Entrar na Área do Irmão
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap">
      <div className="article">
        <article>
          <Link className="lnk" href={`/blog?categoria=${encodeURIComponent(p.category)}`}>
            ← {p.category}
          </Link>
          {!published && (
            <div className="notice" style={{ marginTop: 14 }}>
              {p.status === "revisao" ? "Em revisão — ainda não publicado." : "Rascunho — ainda não publicado."}
            </div>
          )}
          <div className="meta" style={{ margin: "14px 0 10px" }}>
            <VisBadge entity={p.entity} visibility={p.visibility} /> <EntityBadge entity={p.entity} />
          </div>
          <h1>{p.title}</h1>
          {p.excerpt && (
            <p className="muted" style={{ fontSize: 19, lineHeight: 1.6 }}>
              {p.excerpt}
            </p>
          )}
          <div className="author" style={{ margin: "18px 0 24px" }}>
            <span className="avatar">{authorName.slice(0, 2).toUpperCase()}</span>
            <span>
              <strong>{authorName}</strong>
              <br />
              <span className="meta">Publicado em {formatDate(p.publishedAt)}</span>
            </span>
          </div>
          <Prose body={p.body} />
          {canEditPost(v, p) && (
            <p style={{ marginTop: 28 }}>
              <Link className="btn sec sm" href={`/admin/posts/${p.id}`}>
                Editar post
              </Link>
            </p>
          )}
        </article>
      </div>
    </div>
  );
}
