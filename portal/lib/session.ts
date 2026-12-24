import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "./db";
import { members } from "./db/schema";
import type { Viewer } from "./access";

/**
 * Quem está vendo a página. Relê o membro do banco a cada requisição:
 * inativar alguém ou mudar o grau vale na hora, mesmo com sessão aberta.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const session = await auth();
  const memberId = (session as { memberId?: string } | null)?.memberId;
  if (!memberId) return null;
  const [m] = await db
    .select({
      id: members.id,
      name: members.name,
      email: members.email,
      entity: members.entity,
      level: members.level,
      role: members.role,
    })
    .from(members)
    .where(and(eq(members.id, memberId), eq(members.status, "ativo")))
    .limit(1);
  return m ?? null;
});

export async function requireViewer(): Promise<Viewer> {
  const v = await getViewer();
  if (!v) redirect("/entrar");
  return v;
}
