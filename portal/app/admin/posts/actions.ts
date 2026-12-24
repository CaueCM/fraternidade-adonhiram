"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";
import { canEditPost, canPublish, canWrite, writableEntities } from "@/lib/access";
import { CATEGORIES, ENTITY_IDS, maxLevel } from "@/lib/entities";
import { uniqueSlug } from "@/lib/posts";
import { requireViewer } from "@/lib/session";

export type FormState = { error?: string } | undefined;

const PostInput = z.object({
  title: z.string().trim().min(5, "O título precisa de pelo menos 5 letras.").max(160),
  excerpt: z.string().trim().max(300, "O resumo pode ter até 300 caracteres."),
  body: z.string().trim().min(20, "Escreva o texto do post.").max(100_000),
  category: z.enum(CATEGORIES),
  entity: z.enum(ENTITY_IDS),
  visibility: z.coerce.number().int().min(0),
  status: z.enum(["rascunho", "revisao", "publicado"]),
  featured: z.literal("on").optional(),
});

export async function savePost(_prev: FormState, fd: FormData): Promise<FormState> {
  const v = await requireViewer();
  if (!canWrite(v)) return { error: "Você não tem permissão para publicar." };

  const parsed = PostInput.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const d = parsed.data;

  if (!writableEntities(v).includes(d.entity)) return { error: "Você não pode publicar nesta entidade." };
  if (d.visibility > maxLevel(d.entity)) return { error: "Público inválido para esta entidade." };
  const publisher = canPublish(v, d.entity);
  if (d.status === "publicado" && !publisher) {
    return { error: "Seu post precisa passar pela revisão de um administrador. Envie para revisão." };
  }

  const id = String(fd.get("id") ?? "") || null;
  const values = {
    title: d.title,
    excerpt: d.excerpt,
    body: d.body,
    category: d.category,
    entity: d.entity,
    visibility: d.visibility,
    status: d.status,
    featured: publisher ? d.featured === "on" : false,
  };

  let slug: string;
  if (id) {
    const [current] = await db.select().from(posts).where(eq(posts.id, id));
    if (!current || !canEditPost(v, current)) return { error: "Post não encontrado." };
    slug = current.status === "publicado" ? current.slug : await uniqueSlug(d.title, id);
    const publishedAt = d.status === "publicado" ? (current.publishedAt ?? new Date()) : null;
    await db.update(posts).set({ ...values, slug, publishedAt }).where(eq(posts.id, id));
  } else {
    slug = await uniqueSlug(d.title);
    await db.insert(posts).values({
      ...values,
      slug,
      authorId: v.id,
      publishedAt: d.status === "publicado" ? new Date() : null,
    });
  }

  revalidatePath("/", "layout");
  redirect(`/admin/posts?ok=${d.status}`);
}

export async function deletePost(fd: FormData) {
  const v = await requireViewer();
  const id = String(fd.get("id") ?? "");
  const [current] = await db.select().from(posts).where(eq(posts.id, id));
  if (!current || !canEditPost(v, current)) return;
  await db.delete(posts).where(eq(posts.id, id));
  revalidatePath("/", "layout");
  redirect("/admin/posts?ok=excluido");
}
