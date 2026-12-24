"use client";

import { upload } from "@vercel/blob/client";
import { useEffect, useRef, useState } from "react";
import { FILE_ACCEPT, FILE_TYPES, IMAGE_TYPES, MEDIA_LIMITS, fileLabel, formatBytes, typeOf, type MediaItem, type MediaKind } from "@/lib/media";

type Entry = MediaItem & {
  key: string;
  /** Endereço para a miniatura: o arquivo local enquanto envia, ou /arquivos/<id>. */
  preview?: string;
  progress?: number;
  error?: string;
};

const MB = 1024 * 1024;

function safeName(name: string) {
  const dot = name.lastIndexOf(".");
  const base = (dot > 0 ? name.slice(0, dot) : name)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "arquivo";
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "") : "";
  return ext ? `${base}.${ext}` : base;
}

/** Reduz a foto no navegador (lado maior 2000 px, JPEG 85%) para economizar espaço e dados. */
async function shrinkImage(file: File): Promise<{ blob: Blob; name: string }> {
  if (file.type === "image/gif") return { blob: file, name: file.name };
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MEDIA_LIMITS.imageMaxSide / Math.max(bmp.width, bmp.height));
  if (scale === 1 && file.size <= 1.5 * MB) {
    bmp.close();
    return { blob: file, name: file.name };
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff"; // PNG transparente vira fundo branco
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Falha ao reduzir a imagem."))), "image/jpeg", 0.85));
  return { blob, name: file.name.replace(/\.[^.]+$/, "") + ".jpg" };
}

export function MediaUploader({
  initial,
  prefix,
  storage,
  onBusyChange,
}: {
  initial: (MediaItem & { id: string })[];
  /** Pasta do membro no armazenamento (posts/<id>/). */
  prefix: string;
  storage: "blob" | "local";
  onBusyChange: (busy: boolean) => void;
}) {
  const [items, setItems] = useState<Entry[]>(() => initial.map((m) => ({ ...m, key: m.id, preview: `/arquivos/${m.id}` })));
  const [notice, setNotice] = useState<string | null>(null);
  const imgInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const images = items.filter((i) => i.kind === "imagem");
  const files = items.filter((i) => i.kind === "arquivo");
  const busy = items.some((i) => i.progress !== undefined && !i.error);
  useEffect(() => onBusyChange(busy), [busy, onBusyChange]);

  const patch = (key: string, p: Partial<Entry>) => setItems((all) => all.map((i) => (i.key === key ? { ...i, ...p } : i)));

  async function send(entry: Entry, body: Blob, name: string) {
    const pathname = prefix + safeName(name);
    try {
      let result: { pathname: string; contentType: string };
      if (storage === "blob") {
        const r = await upload(pathname, body, {
          access: "private",
          handleUploadUrl: "/api/upload",
          clientPayload: entry.kind,
          contentType: body.type,
          multipart: body.size > 8 * MB,
          onUploadProgress: ({ percentage }) => patch(entry.key, { progress: percentage }),
        });
        result = { pathname: r.pathname, contentType: r.contentType };
      } else {
        const fd = new FormData();
        fd.set("file", new File([body], name, { type: body.type }));
        fd.set("pathname", pathname);
        fd.set("kind", entry.kind);
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Falha no envio.");
        result = json;
      }
      patch(entry.key, { pathname: result.pathname, contentType: result.contentType, size: body.size, progress: undefined });
    } catch (e) {
      patch(entry.key, { error: (e as Error).message || "Falha no envio.", progress: undefined });
    }
  }

  async function add(list: FileList | null, kind: MediaKind) {
    if (!list?.length) return;
    const problems: string[] = [];
    const room = kind === "imagem" ? MEDIA_LIMITS.maxImages - images.length : MEDIA_LIMITS.maxFiles - files.length;
    const chosen = [...list];
    if (chosen.length > room) problems.push(`Limite de ${kind === "imagem" ? MEDIA_LIMITS.maxImages + " imagens" : MEDIA_LIMITS.maxFiles + " arquivos"} por post; ${chosen.length - Math.max(room, 0)} ficaram de fora.`);

    const accepted: { entry: Entry; file: File }[] = [];
    for (const raw of chosen.slice(0, Math.max(room, 0))) {
      const type = typeOf(raw);
      const file = raw.type ? raw : new File([raw], raw.name, { type });
      const okType = kind === "imagem" ? IMAGE_TYPES.includes(type) : type in FILE_TYPES;
      const max = kind === "imagem" ? MEDIA_LIMITS.maxImageInputBytes : MEDIA_LIMITS.maxFileBytes;
      if (!okType) {
        problems.push(`"${file.name}": tipo não aceito.`);
        continue;
      }
      if (file.size > max) {
        problems.push(`"${file.name}" tem ${formatBytes(file.size)}; o máximo é ${formatBytes(max)}.`);
        continue;
      }
      const key = crypto.randomUUID();
      accepted.push({
        file,
        entry: {
          key,
          kind,
          pathname: "",
          name: file.name,
          contentType: file.type,
          size: file.size,
          caption: "",
          progress: 0,
          preview: kind === "imagem" ? URL.createObjectURL(file) : undefined,
        },
      });
    }
    setNotice(problems.length ? problems.join(" ") : null);
    setItems((all) => [...all, ...accepted.map((a) => a.entry)]);

    for (const { entry, file } of accepted) {
      if (kind === "imagem") {
        try {
          const { blob, name } = await shrinkImage(file);
          if (blob.size > MEDIA_LIMITS.maxImageBytes) {
            patch(entry.key, { error: `Mesmo reduzida, a imagem ficou com ${formatBytes(blob.size)} (máx. ${formatBytes(MEDIA_LIMITS.maxImageBytes)}).`, progress: undefined });
            continue;
          }
          await send(entry, blob, name);
        } catch {
          patch(entry.key, { error: "Não foi possível ler esta imagem.", progress: undefined });
        }
      } else {
        await send(entry, file, file.name);
      }
    }
  }

  function move(key: string, dir: -1 | 1) {
    setItems((all) => {
      const imgs = all.filter((i) => i.kind === "imagem");
      const idx = imgs.findIndex((i) => i.key === key);
      const to = idx + dir;
      if (to < 0 || to >= imgs.length) return all;
      [imgs[idx], imgs[to]] = [imgs[to], imgs[idx]];
      return [...imgs, ...all.filter((i) => i.kind === "arquivo")];
    });
  }

  const remove = (key: string) => setItems((all) => all.filter((i) => i.key !== key));

  // Só vão para o servidor os itens já enviados com sucesso.
  const payload: MediaItem[] = items
    .filter((i) => i.pathname && !i.error && i.progress === undefined)
    .map(({ id, kind, pathname, name, contentType, size, caption }) => ({ id, kind, pathname, name, contentType, size, caption }));

  return (
    <div className="media">
      <input type="hidden" name="media" value={JSON.stringify(payload)} />

      <div className="media-sec">
        <div className="media-head">
          <div>
            <strong>Imagens</strong> <span className="muted">({images.length}/{MEDIA_LIMITS.maxImages})</span>
            <span className="hint">Com mais de uma, aparecem em carrossel. A primeira é a capa do post.</span>
          </div>
          <button type="button" className="btn sec sm" onClick={() => imgInput.current?.click()} disabled={images.length >= MEDIA_LIMITS.maxImages}>
            Adicionar imagens
          </button>
          <input ref={imgInput} type="file" accept={IMAGE_TYPES.join(",")} multiple hidden onChange={(e) => { add(e.target.files, "imagem"); e.target.value = ""; }} />
        </div>
        {images.length > 0 && (
          <ul className="thumbs">
            {images.map((i, n) => (
              <li key={i.key} className={i.error ? "bad" : undefined}>
                <span className="thumb">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {i.preview && <img src={i.preview} alt="" />}
                  {n === 0 && !i.error && <span className="cover-tag">Capa</span>}
                  {i.progress !== undefined && !i.error && (
                    <span className="bar-wrap" aria-label={`Enviando ${Math.round(i.progress)}%`}>
                      <span className="bar" style={{ width: `${Math.max(4, i.progress)}%` }} />
                    </span>
                  )}
                </span>
                {i.error ? (
                  <span className="err-txt">{i.error}</span>
                ) : (
                  <input type="text" placeholder="Legenda (opcional)" maxLength={200} value={i.caption} onChange={(e) => patch(i.key, { caption: e.target.value })} aria-label={`Legenda da imagem ${n + 1}`} />
                )}
                <span className="thumb-actions">
                  <button type="button" onClick={() => move(i.key, -1)} disabled={n === 0 || !!i.error} aria-label="Mover para a esquerda">←</button>
                  <button type="button" onClick={() => move(i.key, 1)} disabled={n === images.length - 1 || !!i.error} aria-label="Mover para a direita">→</button>
                  <button type="button" className="rm" onClick={() => remove(i.key)} aria-label={`Remover ${i.name}`}>Remover</button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="media-sec">
        <div className="media-head">
          <div>
            <strong>Arquivos anexos</strong> <span className="muted">({files.length}/{MEDIA_LIMITS.maxFiles})</span>
            <span className="hint">PDF, Word, Excel, PowerPoint, LibreOffice, TXT ou MP3, até {formatBytes(MEDIA_LIMITS.maxFileBytes)} cada.</span>
          </div>
          <button type="button" className="btn sec sm" onClick={() => fileInput.current?.click()} disabled={files.length >= MEDIA_LIMITS.maxFiles}>
            Adicionar arquivos
          </button>
          <input ref={fileInput} type="file" accept={FILE_ACCEPT} multiple hidden onChange={(e) => { add(e.target.files, "arquivo"); e.target.value = ""; }} />
        </div>
        {files.length > 0 && (
          <ul className="att-list">
            {files.map((f) => (
              <li key={f.key} className={f.error ? "bad" : undefined}>
                <span className="ext">{fileLabel(f.contentType, f.name)}</span>
                <span className="att-name">
                  {f.name}
                  <small>{f.error ?? (f.progress !== undefined ? `Enviando… ${Math.round(f.progress)}%` : formatBytes(f.size))}</small>
                </span>
                <button type="button" className="lnk rm" onClick={() => remove(f.key)} aria-label={`Remover ${f.name}`}>Remover</button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {notice && <div className="flash err" role="alert">{notice}</div>}
      <p className="hint" style={{ margin: 0 }}>
        Fotos de até {formatBytes(MEDIA_LIMITS.maxImageInputBytes)} (JPG, PNG, WebP ou GIF) são reduzidas automaticamente antes do envio. Vídeos não são aceitos: publique no YouTube e cole o link no texto. Imagens e arquivos seguem a mesma restrição de grau do post.
      </p>
    </div>
  );
}
