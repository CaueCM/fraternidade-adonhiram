"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { familyMembers, members } from "@/lib/db/schema";
import { assignableRoles, canManageMember } from "@/lib/access";
import { ENTITY_IDS, maxLevel, ROLES } from "@/lib/entities";
import { requireViewer } from "@/lib/session";

export type FormState = { error?: string } | undefined;

const optional = z
  .string()
  .trim()
  .max(200)
  .transform((s) => s || null);
const date = z
  .string()
  .trim()
  .refine((s) => s === "" || /^\d{4}-\d{2}-\d{2}$/.test(s), "Data inválida")
  .transform((s) => s || null);

const MemberInput = z.object({
  name: z.string().trim().min(3, "Informe o nome completo.").max(120),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("E-mail inválido.")),
  entity: z.enum(ENTITY_IDS),
  level: z.coerce.number().int().min(1),
  role: z.enum(ROLES),
  status: z.enum(["ativo", "inativo"]),
  cim: optional,
  cargo: optional,
  phone: optional,
  birthday: date,
});

const FamilyInput = z.object({
  name: z.string().trim().min(2).max(120),
  relation: z.string().trim().min(2).max(40),
  phone: optional,
  birthday: date,
});

function readFamily(fd: FormData) {
  const rows: z.input<typeof FamilyInput>[] = [];
  for (let i = 0; i < 20; i++) {
    const name = String(fd.get(`family.${i}.name`) ?? "").trim();
    if (!name) continue;
    rows.push({
      name,
      relation: String(fd.get(`family.${i}.relation`) ?? ""),
      phone: String(fd.get(`family.${i}.phone`) ?? ""),
      birthday: String(fd.get(`family.${i}.birthday`) ?? ""),
    });
  }
  return rows;
}

export async function saveMember(_prev: FormState, fd: FormData): Promise<FormState> {
  const v = await requireViewer();
  const id = String(fd.get("id") ?? "") || null;

  const parsed = MemberInput.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const data = parsed.data;

  const fam = z.array(FamilyInput).safeParse(readFamily(fd));
  if (!fam.success) return { error: "Confira os familiares: nome e parentesco são obrigatórios." };

  if (data.level > maxLevel(data.entity)) return { error: "Grau/nível inválido para esta entidade." };
  if (!assignableRoles(v).includes(data.role) || !canManageMember(v, data)) {
    return { error: "Você não tem permissão para cadastrar membros com esta entidade ou perfil." };
  }

  if (id) {
    const [current] = await db.select().from(members).where(eq(members.id, id));
    if (!current || !canManageMember(v, current)) return { error: "Membro não encontrado." };
    // Evita que alguém tire o próprio acesso por engano.
    if (current.id === v.id && (data.role !== current.role || data.status !== "ativo" || data.entity !== current.entity)) {
      return { error: "Você não pode mudar o próprio perfil, entidade ou status. Peça a outro administrador." };
    }
  }

  const [dupe] = await db
    .select({ id: members.id })
    .from(members)
    .where(id ? and(eq(members.email, data.email), ne(members.id, id)) : eq(members.email, data.email));
  if (dupe) return { error: "Já existe um membro com este e-mail." };

  await db.transaction(async (tx) => {
    let memberId = id;
    if (memberId) {
      await tx.update(members).set(data).where(eq(members.id, memberId));
      await tx.delete(familyMembers).where(eq(familyMembers.memberId, memberId));
    } else {
      const [created] = await tx.insert(members).values(data).returning({ id: members.id });
      memberId = created.id;
    }
    if (fam.data.length) {
      await tx.insert(familyMembers).values(fam.data.map((f) => ({ ...f, memberId: memberId! })));
    }
  });

  revalidatePath("/admin/membros");
  redirect(`/admin/membros?ok=${id ? "atualizado" : "criado"}`);
}
