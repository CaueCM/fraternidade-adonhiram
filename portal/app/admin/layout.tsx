import { notFound } from "next/navigation";
import Link from "next/link";
import { canManageMembers, canWrite } from "@/lib/access";
import { ENTITIES, ROLE_LABELS } from "@/lib/entities";
import { requireViewer } from "@/lib/session";

export const metadata = { title: "Administração", robots: { index: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const v = await requireViewer();
  if (!canWrite(v)) notFound();

  return (
    <div className="wrap admin">
      <nav className="admin-nav" aria-label="Administração">
        <div className="notice" style={{ marginBottom: 8 }}>
          {ROLE_LABELS[v.role]} · {v.role === "master" ? "todas as entidades" : ENTITIES[v.entity].short}
        </div>
        <Link href="/admin/posts">Posts</Link>
        <Link href="/admin/posts/novo">Novo post</Link>
        {canManageMembers(v) && <Link href="/admin/membros">Membros</Link>}
        {canManageMembers(v) && <Link href="/admin/membros/novo">Cadastrar membro</Link>}
      </nav>
      <div>{children}</div>
    </div>
  );
}
