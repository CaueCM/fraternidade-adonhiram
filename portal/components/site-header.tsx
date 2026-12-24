import Image from "next/image";
import Link from "next/link";
import { signOut } from "@/auth";
import { canManageMembers, canWrite } from "@/lib/access";
import { levelLabel, ENTITIES } from "@/lib/entities";
import { getViewer } from "@/lib/session";
import { HeaderNav, type NavItem } from "./header-nav";
import { Icon } from "./icon";

export async function SiteHeader() {
  const v = await getViewer();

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
      <HeaderNav
        items={items}
        brand={
          <Link className="brand" href="/" aria-label="Fraternidade Adonhiram — início">
            <Image src="/img/aguia.jpg" alt="" width={56} height={56} />
            <span>
              <span className="t1">Fraternidade Adonhiram</span>
              <span className="t2">A.R.L.S. nº 2503 · Praia Grande</span>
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
