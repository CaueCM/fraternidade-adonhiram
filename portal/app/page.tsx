import Image from "next/image";
import Link from "next/link";
import { LockedNote, PostCard } from "@/components/post-bits";
import { ENTITIES } from "@/lib/entities";
import { listPublished } from "@/lib/posts";
import { getViewer } from "@/lib/session";

export default async function Home() {
  const v = await getViewer();
  const { rows, hidden } = await listPublished(v, { limit: 6 });

  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <div>
            <span className="eyebrow">Augusta e Respeitável Loja Simbólica</span>
            <h1>A memória e a vida da nossa Loja, em um só lugar</h1>
            <p>Trabalhos, informes, eventos e a história da Fraternidade Adonhiram e das entidades coirmãs.</p>
          </div>
        </div>
        <div className="checker" style={{ height: 8 }} />
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <h2>Últimas do blog</h2>
            <Link className="lnk" href="/blog">
              Todos os artigos →
            </Link>
          </div>
          {rows.length ? (
            <div className="grid g3">
              {rows.map((p) => (
                <PostCard key={p.slug} p={p} />
              ))}
            </div>
          ) : (
            <p className="empty">Nenhum post publicado ainda.</p>
          )}
          <div style={{ marginTop: 16 }}>
            <LockedNote count={hidden} logged={!!v} />
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <h2>A Loja e as coirmãs</h2>
          </div>
          <div className="grid g3">
            {Object.values(ENTITIES).map((e) => (
              <Link key={e.id} className="card ent-card" href={`/blog?entidade=${e.id}`}>
                {e.logo ? (
                  <Image src={e.logo} alt="" width={72} height={72} />
                ) : (
                  <span className="mono" aria-hidden="true">
                    {e.mono}
                  </span>
                )}
                <span style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <span className="eyebrow">{e.kind}</span>
                  <strong className="serif" style={{ fontSize: 17, color: "var(--primary-dark)" }}>
                    {e.name}
                  </strong>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
