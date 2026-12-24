import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LockedNote, PostCard } from "@/components/post-bits";
import { canWrite } from "@/lib/access";
import { CATEGORIES, ENTITIES, isEntityId, type Category } from "@/lib/entities";
import { listPublished } from "@/lib/posts";
import { getViewer } from "@/lib/session";
import { getView } from "@/lib/view";

export const metadata: Metadata = { title: "Blog" };

const isCategory = (c: unknown): c is Category =>
  typeof c === "string" && (CATEGORIES as readonly string[]).includes(c);

export default async function BlogPage({ searchParams }: PageProps<"/blog">) {
  const sp = await searchParams;
  const category = isCategory(sp.categoria) ? sp.categoria : undefined;
  // Links antigos com ?entidade= passam a escolher a aba do site.
  if (isEntityId(sp.entidade)) redirect(`/ver?e=${sp.entidade}&volta=/blog`);
  const view = await getView();
  const ent = view ? ENTITIES[view] : null;
  const v = await getViewer();
  const { rows, hidden } = await listPublished(v, { category, entity: view ?? undefined });

  const href = (c?: string) => (c ? `/blog?categoria=${encodeURIComponent(c)}` : "/blog");

  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <div>
            <span className="eyebrow">{ent ? ent.name : "Artigos e notícias"}</span>
            <h1>Blog</h1>
            <p>
              {ent
                ? `Os posts de ${ent.short}, do mais novo para o mais antigo.`
                : "Trabalhos dos Irmãos, informes do GOB, eventos e a história da Loja e das coirmãs, do mais novo para o mais antigo."}
            </p>
          </div>
        </div>
        <div className="checker" style={{ height: 8 }} />
      </section>
      <div className="wrap section">
        <div className="toolbar">
          <div className="chips" role="group" aria-label="Categorias">
            <Link className={`chip ${!category ? "on" : ""}`} href={href()}>
              Todos
            </Link>
            {CATEGORIES.map((c) => (
              <Link key={c} className={`chip ${category === c ? "on" : ""}`} href={href(c)}>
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
        {rows.length ? (
          <div className="grid g3">
            {rows.map((p) => (
              <PostCard key={p.slug} p={p} />
            ))}
          </div>
        ) : (
          <p className="empty">{ent ? `Nenhum artigo de ${ent.short} nesta categoria.` : "Nenhum artigo nesta categoria."}</p>
        )}
        <div style={{ marginTop: 16 }}>
          <LockedNote count={hidden} logged={!!v} />
        </div>
      </div>
    </>
  );
}
