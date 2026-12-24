import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, count, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { familyMembers, members } from "@/lib/db/schema";
import { canManageMembers, manageableEntities } from "@/lib/access";
import { ENTITIES, levelLabel, ROLE_LABELS } from "@/lib/entities";
import { formatDate } from "@/components/post-bits";
import { requireViewer } from "@/lib/session";

const OK: Record<string, string> = { criado: "Membro cadastrado.", atualizado: "Cadastro atualizado." };

export default async function MembrosPage({ searchParams }: PageProps<"/admin/membros">) {
  const v = await requireViewer();
  if (!canManageMembers(v)) notFound();
  const ok = (await searchParams).ok;
  const ents = manageableEntities(v);

  const rows = await db
    .select()
    .from(members)
    .where(inArray(members.entity, ents))
    .orderBy(asc(members.entity), asc(members.status), asc(members.name));
  const famCounts = await db
    .select({ memberId: familyMembers.memberId, n: count() })
    .from(familyMembers)
    .groupBy(familyMembers.memberId);
  const fam = new Map(famCounts.map((f) => [f.memberId, f.n]));
  const ativos = rows.filter((r) => r.status === "ativo").length;

  return (
    <>
      <div className="section-head" style={{ marginBottom: 16 }}>
        <h1 className="serif" style={{ fontSize: 28, margin: 0 }}>
          Membros
        </h1>
        <Link className="btn pri sm" href="/admin/membros/novo">
          Cadastrar membro
        </Link>
      </div>
      {typeof ok === "string" && OK[ok] && <div className="flash ok">{OK[ok]}</div>}
      <div className="stats">
        <div className="stat">
          <b>{ativos}</b>ativos
        </div>
        <div className="stat">
          <b>{rows.length - ativos}</b>inativos
        </div>
        <div className="stat">
          <b>{rows.filter((r) => !r.lastLoginAt && r.status === "ativo").length}</b>ainda não entraram
        </div>
      </div>
      {rows.length ? (
        <div className="table-wrap">
          <table className="cards">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Entidade</th>
                <th>Grau / nível</th>
                <th>Perfil</th>
                <th>Família</th>
                <th>Último acesso</th>
                <th>Status</th>
                <th>
                  <span className="sr">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id}>
                  <td data-label="Nome">
                    <strong>{m.name}</strong>
                    <br />
                    <span className="muted" style={{ fontSize: 13 }}>
                      {m.email}
                      {m.cargo ? ` · ${m.cargo}` : ""}
                    </span>
                  </td>
                  <td data-label="Entidade">{ENTITIES[m.entity].short}</td>
                  <td data-label="Grau / nível">{levelLabel(m.entity, m.level)}</td>
                  <td data-label="Perfil">{ROLE_LABELS[m.role]}</td>
                  <td data-label="Família">{fam.get(m.id) ?? 0}</td>
                  <td data-label="Último acesso">{m.lastLoginAt ? formatDate(m.lastLoginAt) : "Nunca"}</td>
                  <td data-label="Status">
                    <span className={`badge ${m.status === "ativo" ? "pub" : "off"}`}>
                      {m.status === "ativo" ? "Ativo" : "Inativo"}
                    </span>
                  </td>
                  <td className="actions">
                    {(v.role === "master" || m.role !== "master") && (
                      <Link className="lnk" href={`/admin/membros/${m.id}`}>
                        Editar
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty">Nenhum membro cadastrado ainda.</p>
      )}
      <p className="help" style={{ marginTop: 12 }}>
        Membros não são apagados: inative o cadastro para tirar o acesso. Os posts dele continuam no ar.
      </p>
    </>
  );
}
