import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { canWrite } from "@/lib/access";
import { FILE_TYPES, IMAGE_TYPES, MEDIA_LIMITS, uploadPrefix } from "@/lib/media";
import { getViewer } from "@/lib/session";
import { saveLocal, usesBlob } from "@/lib/storage";

/**
 * Envio de imagens e anexos dos posts.
 * Com Vercel Blob: o navegador pede aqui uma autorização curta e manda o arquivo direto ao Blob
 * (não passa pelo limite de 4,5 MB das funções). Sem Blob (desenvolvimento): recebe o arquivo aqui.
 */
export async function POST(request: Request) {
  const v = await getViewer();
  if (!canWrite(v)) return NextResponse.json({ error: "Sem permissão." }, { status: 403 });
  const prefix = uploadPrefix(v!.id);

  if (!usesBlob) {
    const fd = await request.formData();
    const file = fd.get("file");
    const pathname = String(fd.get("pathname") ?? "");
    const kind = fd.get("kind");
    if (!(file instanceof File) || !pathname.startsWith(prefix) || pathname.includes("..")) {
      return NextResponse.json({ error: "Envio inválido." }, { status: 400 });
    }
    const types = kind === "imagem" ? IMAGE_TYPES : Object.keys(FILE_TYPES);
    const max = kind === "imagem" ? MEDIA_LIMITS.maxImageBytes : MEDIA_LIMITS.maxFileBytes;
    if (!types.includes(file.type) || file.size > max) {
      return NextResponse.json({ error: "Tipo ou tamanho não permitido." }, { status: 400 });
    }
    const unique = pathname.replace(/(\.[^./]+)?$/, `-${crypto.randomUUID().slice(0, 8)}$1`);
    await saveLocal(unique, await file.arrayBuffer());
    return NextResponse.json({ pathname: unique, contentType: file.type });
  }

  const body = (await request.json()) as HandleUploadBody;
  try {
    const json = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        if (!pathname.startsWith(prefix) || pathname.includes("..")) throw new Error("Caminho inválido.");
        const image = clientPayload === "imagem";
        return {
          allowedContentTypes: image ? IMAGE_TYPES : Object.keys(FILE_TYPES),
          maximumSizeInBytes: image ? MEDIA_LIMITS.maxImageBytes : MEDIA_LIMITS.maxFileBytes,
          addRandomSuffix: true,
          validUntil: Date.now() + 10 * 60 * 1000,
        };
      },
      // O registro no banco é feito ao salvar o post; nada a fazer aqui.
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
