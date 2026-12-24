import Image from "next/image";
import Link from "next/link";
import { LockedNote, PostCard } from "@/components/post-bits";
import { ENTITIES } from "@/lib/entities";
import { listPublished } from "@/lib/posts";
import { getViewer } from "@/lib/session";
import { getView } from "@/lib/view";

export default async function Home() {
  const v = await getViewer();
  const view = await getView();
  const ent = view ? ENTITIES[view] : null;
  const { rows, hidden } = await listPublished(v, { limit: 6, entity: view ?? undefined });
  const others = Object.values(ENTITIES).filter((e) => e.id !== view);

  return (
    <>
      <section className="page-head">
        <div className="wrap">
          {ent?.logo && <Image src={ent.logo} alt="" width={96} height={96} />}
          <div>
            {ent ? (
              <>
                <span className="eyebrow">{ent.kind}</span>
                <h1>{ent.name}</h1>
                <p>{ent.intro}</p>
              </>
            ) : (
              <>
                <span className="eyebrow">Augusta e Respeitável Loja Simbólica</span>
                <h1>A memória e a vida da nossa Loja, em um só lugar</h1>
                <p>Trabalhos, informes, eventos e a história da Fraternidade Adonhiram e das entidades coirmãs.</p>
              </>
            )}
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
            <p className="empty">{ent ? `Nenhum post publicado de ${ent.short} ainda.` : "Nenhum post publicado ainda."}</p>
          )}
          <div style={{ marginTop: 16 }}>
            <LockedNote count={hidden} logged={!!v} />
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <h2>{ent ? "Conheça também" : "A Loja e as coirmãs"}</h2>
          </div>
          <div className="grid g3">
            {others.map((e) => (
              // Trocar de entidade muda a aba do site inteiro.
              <a key={e.id} className="card ent-card" data-ent={e.id} href={`/ver?e=${e.id}&volta=/`}>
                {e.logo ? (
                  <Image src={e.logo} alt="" width={72} height={72} />
                ) : (
                  <span className="mono" aria-hidden="true">
                    {e.mono}
                  </span>
                )}
                <span style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <span className="eyebrow">{e.kind}</span>
                  <strong className="serif">{e.name}</strong>
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
