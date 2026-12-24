import type { Metadata } from "next";
import Link from "next/link";
import { LockedNote, PostCard } from "@/components/post-bits";
import { canWrite } from "@/lib/access";
import { CATEGORIES, ENTITIES, ENTITY_IDS, isEntityId, type Category } from "@/lib/entities";
import { listPublished } from "@/lib/posts";
import { getViewer } from "@/lib/session";

export const metadata: Metadata = { title: "Blog" };

const isCategory = (c: unknown): c is Category =>
  typeof c === "string" && (CATEGORIES as readonly string[]).includes(c);

export default async function BlogPage({ searchParams }: PageProps<"/blog">) {
  const sp = await searchParams;
  const category = isCategory(sp.categoria) ? sp.categoria : undefined;
  const entity = isEntityId(sp.entidade) ? sp.entidade : undefined;
  const v = await getViewer();
  const { rows, hidden } = await listPublished(v, { category, entity });

  const href = (c?: string, e?: string) => {
    const q = new URLSearchParams();
    if (c) q.set("categoria", c);
    if (e) q.set("entidade", e);
    const s = q.toString();
    return s ? `/blog?${s}` : "/blog";
  };

  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <div>
            <span className="eyebrow">Artigos e notícias</span>
            <h1>Blog</h1>
            <p>Trabalhos dos Irmãos, informes do GOB, eventos e a história da Loja, do mais novo para o mais antigo.</p>
          </div>
        </div>
        <div className="checker" style={{ height: 8 }} />
      </section>
      <div className="wrap section">
        <div className="toolbar">
          <div className="chips" role="group" aria-label="Categorias">
            <Link className={`chip ${!category ? "on" : ""}`} href={href(undefined, entity)}>
              Todos
            </Link>
            {CATEGORIES.map((c) => (
              <Link key={c} className={`chip ${category === c ? "on" : ""}`} href={href(c, entity)}>
                {c}
              </Link>
            ))}
          </div>
          {canWrite(v) && (
            <Link className="btn pri sm" href="/admin/posts/novo">
              Novo post
            </Link>
          )}
        </div>
        <div className="toolbar">
          <div className="chips" role="group" aria-label="Entidade">
            <Link className={`chip ${!entity ? "on" : ""}`} href={href(category)}>
              Todas
            </Link>
            {ENTITY_IDS.map((e) => (
              <Link key={e} className={`chip ${entity === e ? "on" : ""}`} href={href(category, e)}>
                {ENTITIES[e].short}
              </Link>
            ))}
          </div>
        </div>
        {rows.length ? (
          <div className="grid g3">
            {rows.map((p) => (
              <PostCard key={p.slug} p={p} />
            ))}
          </div>
        ) : (
          <p className="empty">Nenhum artigo nesta combinação de filtros.</p>
        )}
        <div style={{ marginTop: 16 }}>
          <LockedNote count={hidden} logged={!!v} />
        </div>
      </div>
    </>
  );
}
