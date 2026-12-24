import Image from "next/image";
import Link from "next/link";
import { signOut } from "@/auth";
import { canManageMembers, canWrite } from "@/lib/access";
import { levelLabel, ENTITIES } from "@/lib/entities";
import { getViewer } from "@/lib/session";
import { getView } from "@/lib/view";
import { EntityTabs } from "./entity-tabs";
import { HeaderNav, type NavItem } from "./header-nav";
import { Icon } from "./icon";

export async function SiteHeader() {
  const v = await getViewer();
  const view = await getView();
  const brand = BRANDS[view ?? "adonhiram"];

  async function sair() {
    "use server";
    await signOut({ redirectTo: "/" });
  }

  const items: NavItem[] = [
    { href: "/", label: "Início" },
    { href: "/blog", label: "Blog" },
  ];
  if (canWrite(v)) items.push({ href: "/admin/posts", label: canManageMembers(v) ? "Posts" : "Meus posts" });
  if (canManageMembers(v)) items.push({ href: "/admin/membros", label: "Membros" });

  const who = v && (
    <>
      <span className="who">{v.name}</span> · {ENTITIES[v.entity].short} · {levelLabel(v.entity, v.level)}
    </>
  );

  return (
    <>
      <div className="topbar">
        <div className="wrap">
          <span className="orient">Oriente de Praia Grande · Grande Oriente de São Paulo · Grande Oriente do Brasil</span>
          <span className="links">
            {v ? (
              <>
                <span className="hello">Olá, {who}</span>
                <form action={sair} className="inline-form">
                  <button type="submit">Sair</button>
                </form>
              </>
            ) : (
              <Link href="/entrar">
                <Icon name="lock" size={15} /> Área do Irmão
              </Link>
            )}
          </span>
        </div>
      </div>
      <EntityTabs
        current={view}
        tabs={[
          { id: null, label: "Todas", logo: null, mono: "" },
          ...Object.values(ENTITIES).map((e) => ({
            id: e.id,
            label: e.short,
            short: e.id === "damasco" ? "Damasco" : undefined,
            logo: e.logo,
            mono: e.mono,
          })),
        ]}
      />
      <HeaderNav
        items={items}
        brand={
          <Link className="brand" href="/" aria-label={`${brand.t1} — início`}>
            <Image src={brand.logo} alt="" width={56} height={56} />
            <span>
              <span className="t1">{brand.t1}</span>
              <span className="t2">{brand.t2}</span>
            </span>
          </Link>
        }
        mobileExtra={
          v ? (
            <>
              <span className="sec">Sua conta</span>
              <span className="me">{who}</span>
              <form action={sair}>
                <button type="submit">Sair</button>
              </form>
            </>
          ) : (
            <Link href="/entrar">Área do Irmão — entrar</Link>
          )
        }
      />
    </>
  );
}

/** Marca do cabeçalho conforme a aba escolhida ("Todas" usa a da Loja). */
const BRANDS = {
  adonhiram: { logo: "/img/aguia.jpg", t1: "Fraternidade Adonhiram", t2: "A.R.L.S. nº 2503 · Praia Grande" },
  frafem: { logo: "/img/frafem.png", t1: "Frafem", t2: "Cruzeiro do Sul · Praia Grande" },
  damasco: { logo: "/img/damasco.jpg", t1: "Estrada de Damasco", t2: "Associação Beneficente" },
} as const;
