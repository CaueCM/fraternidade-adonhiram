/** Regras de mídia dos posts — usadas no navegador e no servidor. */

const MB = 1024 * 1024;

export const MEDIA_LIMITS = {
  /** Imagens por post (carrossel). */
  maxImages: 20,
  /** Arquivos anexos por post. */
  maxFiles: 10,
  /** Tamanho da foto escolhida, antes de ser reduzida no navegador. */
  maxImageInputBytes: 25 * MB,
  /** Tamanho final de cada imagem enviada (já reduzida). */
  maxImageBytes: 5 * MB,
  /** Tamanho de cada arquivo anexo. */
  maxFileBytes: 25 * MB,
  /** Lado maior da imagem depois de reduzida, em pixels. */
  imageMaxSide: 2000,
};

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

/** Tipos de arquivo aceitos como anexo, com a extensão mostrada ao usuário. */
export const FILE_TYPES: Record<string, string> = {
  "application/pdf": "PDF",
  "application/msword": "DOC",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "DOCX",
  "application/vnd.ms-excel": "XLS",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "XLSX",
  "application/vnd.ms-powerpoint": "PPT",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "PPTX",
  "application/vnd.oasis.opendocument.text": "ODT",
  "application/vnd.oasis.opendocument.spreadsheet": "ODS",
  "application/vnd.oasis.opendocument.presentation": "ODP",
  "text/plain": "TXT",
  "audio/mpeg": "MP3",
  "image/jpeg": "JPG",
  "image/png": "PNG",
};

const EXT_TYPES: Record<string, string> = {
  pdf: "application/pdf", doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  odt: "application/vnd.oasis.opendocument.text", ods: "application/vnd.oasis.opendocument.spreadsheet",
  odp: "application/vnd.oasis.opendocument.presentation", txt: "text/plain", mp3: "audio/mpeg",
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif",
};

/** Tipo do arquivo; alguns sistemas não informam e então vale a extensão. */
export function typeOf(file: { type: string; name: string }) {
  return file.type || EXT_TYPES[file.name.split(".").pop()?.toLowerCase() ?? ""] || "";
}

export const FILE_ACCEPT = Object.keys(FILE_TYPES).join(",") + ",.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.txt,.mp3";

export type MediaKind = "imagem" | "arquivo";

/** Item de mídia como o formulário envia (campo escondido em JSON). */
export type MediaItem = {
  id?: string;
  kind: MediaKind;
  pathname: string;
  name: string;
  contentType: string;
  size: number;
  caption: string;
};

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < MB) return `${Math.round(n / 1024)} KB`;
  return `${(n / MB).toFixed(1).replace(".", ",")} MB`;
}

export function fileLabel(contentType: string, name: string) {
  return FILE_TYPES[contentType] ?? name.split(".").pop()?.toUpperCase() ?? "ARQUIVO";
}

/** Prefixo de caminho de cada membro: o upload só é aceito dentro dele. */
export function uploadPrefix(memberId: string) {
  return `posts/${memberId}/`;
}
