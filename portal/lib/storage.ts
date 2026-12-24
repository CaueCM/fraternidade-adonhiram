import "server-only";
import { createReadStream } from "node:fs";
import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { del, get } from "@vercel/blob";

/**
 * Onde os arquivos ficam:
 * - Produção: Vercel Blob em modo privado (precisa de BLOB_READ_WRITE_TOKEN).
 * - Desenvolvimento sem token: pasta .uploads/ do projeto.
 */
export const usesBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

const LOCAL_DIR = path.join(process.cwd(), ".uploads");

function localPath(pathname: string) {
  const p = path.join(LOCAL_DIR, pathname);
  if (!p.startsWith(LOCAL_DIR + path.sep)) throw new Error("Caminho inválido.");
  return p;
}

export async function saveLocal(pathname: string, data: ArrayBuffer) {
  const p = localPath(pathname);
  await mkdir(path.dirname(p), { recursive: true });
  await writeFile(p, Buffer.from(data));
}

/** Abre o arquivo para leitura. Devolve null se não existir. */
export async function openFile(pathname: string): Promise<ReadableStream<Uint8Array> | null> {
  if (usesBlob) {
    const r = await get(pathname, { access: "private" });
    return r && r.statusCode === 200 ? r.stream : null;
  }
  try {
    const p = localPath(pathname);
    await stat(p);
    return Readable.toWeb(createReadStream(p)) as ReadableStream<Uint8Array>;
  } catch {
    return null;
  }
}

export async function deleteFiles(pathnames: string[]) {
  if (!pathnames.length) return;
  try {
    if (usesBlob) await del(pathnames);
    else await Promise.all(pathnames.map((p) => rm(localPath(p), { force: true })));
  } catch (e) {
    // Um arquivo que sobrou não pode impedir de salvar ou excluir o post.
    console.error("Falha ao apagar arquivos", e);
  }
}
