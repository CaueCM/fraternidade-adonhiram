"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { postMedia, posts } from "@/lib/db/schema";
import { canEditPost, canPublish, canWrite, writableEntities, type Viewer } from "@/lib/access";
import { CATEGORIES, ENTITY_IDS, maxLevel } from "@/lib/entities";
import { uniqueSlug } from "@/lib/posts";
import { FILE_TYPES, IMAGE_TYPES, MEDIA_LIMITS, uploadPrefix } from "@/lib/media";
import { requireViewer } from "@/lib/session";
import { deleteFiles } from "@/lib/storage";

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

const MediaInput = z
  .array(
    z.object({
      id: z.string().optional(),
      kind: z.enum(["imagem", "arquivo"]),
      pathname: z.string().min(1).max(400),
      name: z.string().trim().min(1).max(200),
      contentType: z.string().max(200),
      size: z.number().int().nonnegative(),
      caption: z.string().trim().max(200).default(""),
    }),
  )
  .max(MEDIA_LIMITS.maxImages + MEDIA_LIMITS.maxFiles);
type MediaInput = z.infer<typeof MediaInput>;

/** Confere a lista de mídia enviada pelo formulário. Devolve uma mensagem de erro ou null. */
function checkMedia(v: Viewer, items: MediaInput, existing: Map<string, string>) {
  const imgs = items.filter((i) => i.kind === "imagem").length;
  if (imgs > MEDIA_LIMITS.maxImages) return `No máximo ${MEDIA_LIMITS.maxImages} imagens por post.`;
  if (items.length - imgs > MEDIA_LIMITS.maxFiles) return `No máximo ${MEDIA_LIMITS.maxFiles} arquivos por post.`;
  for (const i of items) {
    if (i.id) {
      if (existing.get(i.id) !== i.pathname) return "Um dos arquivos não pertence a este post.";
      continue;
    }
    // Arquivo novo: precisa estar na pasta de quem está salvando.
    if (!i.pathname.startsWith(uploadPrefix(v.id)) || i.pathname.includes("..")) return "Arquivo enviado inválido.";
    const types = i.kind === "imagem" ? IMAGE_TYPES : Object.keys(FILE_TYPES);
    if (!types.includes(i.contentType)) return `Tipo de arquivo não aceito: ${i.name}.`;
  }
  return null;
}

/** Grava a mídia do post: remove o que saiu, atualiza ordem e legenda, inclui os novos. */
async function syncMedia(postId: string, items: MediaInput) {
  const current = await db.select().from(postMedia).where(eq(postMedia.postId, postId));
  const keep = new Set(items.map((i) => i.id).filter(Boolean));
  const gone = current.filter((m) => !keep.has(m.id));
  for (const m of gone) await db.delete(postMedia).where(eq(postMedia.id, m.id));

  let cover: string | null = null;
  for (const [position, i] of items.entries()) {
    let id = i.id;
    if (id) {
      await db.update(postMedia).set({ caption: i.caption, position }).where(and(eq(postMedia.id, id), eq(postMedia.postId, postId)));
    } else {
      id = crypto.randomUUID();
      await db.insert(postMedia).values({ id, postId, kind: i.kind, pathname: i.pathname, name: i.name, contentType: i.contentType, size: i.size, caption: i.caption, position });
    }
    if (!cover && i.kind === "imagem") cover = `/arquivos/${id}`;
  }
  await db.update(posts).set({ coverUrl: cover }).where(eq(posts.id, postId));
  await deleteFiles(gone.map((m) => m.pathname));
}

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

  let media: MediaInput;
  try {
    const parsedMedia = MediaInput.safeParse(JSON.parse(String(fd.get("media") ?? "[]")));
    if (!parsedMedia.success) return { error: "Lista de imagens e arquivos inválida." };
    media = parsedMedia.data;
  } catch {
    return { error: "Lista de imagens e arquivos inválida." };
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
    const existing = await db.select({ id: postMedia.id, pathname: postMedia.pathname }).from(postMedia).where(eq(postMedia.postId, id));
    const bad = checkMedia(v, media, new Map(existing.map((m) => [m.id, m.pathname])));
    if (bad) return { error: bad };
    slug = current.status === "publicado" ? current.slug : await uniqueSlug(d.title, id);
    const publishedAt = d.status === "publicado" ? (current.publishedAt ?? new Date()) : null;
    await db.update(posts).set({ ...values, slug, publishedAt }).where(eq(posts.id, id));
    await syncMedia(id, media);
  } else {
    const bad = checkMedia(v, media, new Map());
    if (bad) return { error: bad };
    slug = await uniqueSlug(d.title);
    const [created] = await db.insert(posts).values({
      ...values,
      slug,
      authorId: v.id,
      publishedAt: d.status === "publicado" ? new Date() : null,
    }).returning({ id: posts.id });
    await syncMedia(created.id, media);
  }

  revalidatePath("/", "layout");
  redirect(`/admin/posts?ok=${d.status}`);
}

export async function deletePost(fd: FormData) {
  const v = await requireViewer();
  const id = String(fd.get("id") ?? "");
  const [current] = await db.select().from(posts).where(eq(posts.id, id));
  if (!current || !canEditPost(v, current)) return;
  const files = await db.select({ pathname: postMedia.pathname }).from(postMedia).where(eq(postMedia.postId, id));
  await db.delete(postMedia).where(eq(postMedia.postId, id));
  await db.delete(posts).where(eq(posts.id, id));
  await deleteFiles(files.map((f) => f.pathname));
  revalidatePath("/", "layout");
  redirect("/admin/posts?ok=excluido");
}
