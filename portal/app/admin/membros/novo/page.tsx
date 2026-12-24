import { notFound } from "next/navigation";
import { MemberForm } from "@/components/member-form";
import { assignableRoles, canManageMembers, manageableEntities } from "@/lib/access";
import { requireViewer } from "@/lib/session";

export default async function NovoMembroPage() {
  const v = await requireViewer();
  if (!canManageMembers(v)) notFound();
  return (
    <>
      <h1 className="serif" style={{ fontSize: 28, marginTop: 0 }}>
        Cadastrar membro
      </h1>
      <p className="muted">
        Depois de salvar, avise o membro: ele entra em <strong>Área do Irmão → Entrar com Google</strong> usando o
        Gmail cadastrado. Não há senha para criar.
      </p>
      <MemberForm family={[]} entities={manageableEntities(v)} roles={assignableRoles(v)} isSelf={false} />
    </>
  );
}
