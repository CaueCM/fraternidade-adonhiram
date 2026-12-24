import Image from "next/image";
import Link from "next/link";
import { signOut } from "@/auth";
import { canManageMembers, canWrite } from "@/lib/access";
import { levelLabel, ENTITIES } from "@/lib/entities";
import { getViewer } from "@/lib/session";
import { Icon } from "./icon";

export async function SiteHeader() {
  const v = await getViewer();

  async function sair() {
    "use server";
    await signOut({ redirectTo: "/" });
  }

  return (
    <>
      <div className="topbar">
        <div className="wrap">
          <span>Oriente de Praia Grande · Grande Oriente de São Paulo · Grande Oriente do Brasil</span>
          <span className="links">
            {v ? (
              <>
                <span>
                  Olá, <span className="who">{v.name}</span> · {ENTITIES[v.entity].short} ·{" "}
                  {levelLabel(v.entity, v.level)}
                </span>
                {canWrite(v) && (
                  <Link href="/admin">
                    <Icon name={canManageMembers(v) ? "users" : "pen"} size={15} />
                    {canManageMembers(v) ? "Administração" : "Publicar"}
                  </Link>
                )}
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
      <header className="site">
        <div className="wrap bar">
          <Link className="brand" href="/" aria-label="Fraternidade Adonhiram — início">
            <Image src="/img/aguia.jpg" alt="" width={56} height={56} />
            <span>
              <span className="t1">Fraternidade Adonhiram</span>
              <span className="t2">A.R.L.S. nº 2503 · Praia Grande</span>
            </span>
          </Link>
          <nav className="main" aria-label="Principal" style={{ display: "flex" }}>
            <Link href="/">Início</Link>
            <Link href="/blog">Blog</Link>
            {canWrite(v) && <Link href="/admin/posts">Meus posts</Link>}
            {canManageMembers(v) && <Link href="/admin/membros">Membros</Link>}
          </nav>
        </div>
        <div className="checker" style={{ height: 8 }} />
      </header>
    </>
  );
}
