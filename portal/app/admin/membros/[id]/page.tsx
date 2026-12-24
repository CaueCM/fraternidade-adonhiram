import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { MemberForm } from "@/components/member-form";
import { db } from "@/lib/db";
import { familyMembers, members } from "@/lib/db/schema";
import { assignableRoles, canManageMember, manageableEntities } from "@/lib/access";
import { requireViewer } from "@/lib/session";

export default async function EditarMembroPage({ params }: PageProps<"/admin/membros/[id]">) {
  const { id } = await params;
  const v = await requireViewer();
  const [m] = await db.select().from(members).where(eq(members.id, id));
  if (!m || !canManageMember(v, m)) notFound();
  const family = await db
    .select()
    .from(familyMembers)
    .where(eq(familyMembers.memberId, id))
    .orderBy(asc(familyMembers.createdAt));

  return (
    <>
      <h1 className="serif" style={{ fontSize: 28, marginTop: 0 }}>
        {m.name}
      </h1>
      <MemberForm
        member={m}
        family={family}
        entities={manageableEntities(v)}
        roles={assignableRoles(v)}
        isSelf={m.id === v.id}
      />
    </>
  );
}
