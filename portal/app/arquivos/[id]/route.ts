import { eq } from "drizzle-orm";
import { canEditPost, canRead } from "@/lib/access";
import { db } from "@/lib/db";
import { postMedia, posts } from "@/lib/db/schema";
import { getViewer } from "@/lib/session";
import { openFile } from "@/lib/storage";

/**
 * Entrega uma imagem ou anexo de post, conferindo antes se quem pede pode ler o post.
 * Os arquivos ficam privados no Blob; o link direto do Blob não funciona sem esta rota.
 */
export async function GET(request: Request, ctx: RouteContext<"/arquivos/[id]">) {
  const { id } = await ctx.params;
  const [row] = await db
    .select({ m: postMedia, p: posts })
    .from(postMedia)
    .innerJoin(posts, eq(posts.id, postMedia.postId))
    .where(eq(postMedia.id, id))
    .limit(1);
  if (!row) return new Response("Não encontrado", { status: 404 });

  const v = await getViewer();
  const { m, p } = row;
  const published = p.status === "publicado" && p.publishedAt && p.publishedAt <= new Date();
  const allowed = published ? canRead(v, p) : canEditPost(v, p);
  if (!allowed) return new Response("Acesso restrito", { status: v ? 403 : 401 });

  const stream = await openFile(m.pathname);
  if (!stream) return new Response("Arquivo não encontrado", { status: 404 });

  const download = new URL(request.url).searchParams.has("baixar");
  const inline = !download && (m.kind === "imagem" || m.contentType === "application/pdf" || m.contentType.startsWith("audio/"));
  const filename = encodeURIComponent(m.name);
  return new Response(stream, {
    headers: {
      "Content-Type": m.contentType,
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${filename}`,
      // Cache só no navegador de quem tem acesso; nunca em cache compartilhado.
      "Cache-Control": published && p.visibility === 0 ? "public, max-age=3600" : "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
