"use client";

import { usePathname } from "next/navigation";

export type EntityTab = { id: string | null; label: string; logo: string | null; mono: string; /** Nome curto para celular. */ short?: string };

/** Abas de entidade no topo: filtram o site inteiro e trocam as cores. */
export function EntityTabs({ tabs, current }: { tabs: EntityTab[]; current: string | null }) {
  const pathname = usePathname();
  const href = (id: string | null) => {
    const q = new URLSearchParams();
    if (id) q.set("e", id);
    q.set("volta", pathname);
    return `/ver?${q}`;
  };

  return (
    <nav className="ent-tabs" aria-label="Ver o site de">
      <div className="wrap">
        {tabs.map((t) => (
          // <a> comum (não <Link>) para o navegador não pré-carregar e trocar a aba sozinho.
          <a
            key={t.id ?? "todas"}
            href={href(t.id)}
            data-ent={t.id ?? undefined}
            aria-current={t.id === current ? "page" : undefined}
          >
            {t.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={t.logo} alt="" width={26} height={26} />
            ) : t.mono ? (
              <span className="mono" aria-hidden="true">
                {t.mono}
              </span>
            ) : null}
            {t.short ? (
              <>
                <span className="l-full">{t.label}</span>
                <span className="l-short">{t.short}</span>
              </>
            ) : (
              t.label
            )}
          </a>
        ))}
      </div>
    </nav>
  );
}
