import type React from "react";
import Link from "next/link";
import { ENTITIES, visibilityLabel, type EntityId } from "@/lib/entities";
import type { Post } from "@/lib/db/schema";
import { Icon } from "./icon";

export function VisBadge({ entity, visibility }: { entity: EntityId; visibility: number }) {
  if (visibility === 0) return <span className="badge pub">Público</span>;
  const cls = entity === "adonhiram" ? `g${visibility}` : "mem";
  return (
    <span className={`badge ${cls}`}>
      <Icon name="lock" size={12} /> {visibilityLabel(entity, visibility)}
    </span>
  );
}

export function EntityBadge({ entity }: { entity: EntityId }) {
  return <span className="badge ent">{ENTITIES[entity].short}</span>;
}

export const formatDate = (d: Date | null) =>
  d ? d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Sao_Paulo" }) : "—";

export type PostCardData = Pick<
  Post,
  "slug" | "title" | "excerpt" | "category" | "entity" | "visibility" | "publishedAt"
> & { authorName: string; coverUrl?: string | null; preview?: string };

/** Começo do texto, sem as marcações de subtítulo e citação. */
function plainStart(body: string) {
  return body
    .split(/\n\s*\n/)
    .map((b) => b.replace(/^(## |> )/gm, "").replace(/\[([^\]\n]+)\]\([^)\s]+\)/g, "$1").replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join(" ");
}

export function PostCard({ p }: { p: PostCardData }) {
  const ent = ENTITIES[p.entity];
  return (
    <Link className={`card post-card${p.coverUrl ? "" : " text-only"}`} href={`/blog/${p.slug}`} data-ent={p.entity}>
      {p.coverUrl ? (
        <span className="cover r169">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.coverUrl} alt="" loading="lazy" />
        </span>
      ) : (
        // Sem imagem: faixa na cor da entidade, com o brasão, no lugar da foto.
        <span className="band">
          {ent.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={ent.logo} alt="" />
          ) : (
            <span className="mono">{ent.mono}</span>
          )}
          <span>{ent.short}</span>
        </span>
      )}
      <span className="body">
        <span className="meta">
          <span className="eyebrow">{p.category}</span>
          <VisBadge entity={p.entity} visibility={p.visibility} />
        </span>
        <h3>{p.title}</h3>
        {(() => {
          // Sem resumo, o card de texto mostra o começo do post para não ficar vazio.
          const text = p.excerpt || (!p.coverUrl && p.preview ? plainStart(p.preview) : "");
          return text ? <span className="excerpt">{text}</span> : null;
        })()}
        <span className="meta" style={{ marginTop: "auto" }}>
          {formatDate(p.publishedAt)} · {p.authorName} <EntityBadge entity={p.entity} />
        </span>
      </span>
    </Link>
  );
}

/** Renderiza o texto do post: "## " subtítulo, "> " citação, linha em branco separa parágrafos. Sem HTML. */
/** Só abre links seguros: http(s), e-mail e telefone. "www.x.com" vira https://www.x.com. */
function safeHref(raw: string): string | null {
  const url = /^www\./i.test(raw) ? `https://${raw}` : raw;
  return /^(https?:\/\/|mailto:|tel:)/i.test(url) ? url : null;
}

// [texto](endereço)  |  https://...  |  www....
const LINK_RE = /\[([^\]\n]+)\]\(([^)\s]+)\)|((?:https?:\/\/|www\.)[^\s<>()]+[^\s<>().,;:!?"'])/gi;

/** Texto com links clicáveis. Links externos abrem em nova aba. */
function Linked({ text }: { text: string }) {
  const out: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK_RE)) {
    const [whole, label, target, bare] = m;
    const href = safeHref(target ?? bare);
    out.push(text.slice(last, m.index));
    if (href) {
      const external = /^https?:/i.test(href);
      out.push(
        <a key={m.index} href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}>
          {label ?? bare}
        </a>,
      );
    } else {
      out.push(label ?? whole);
    }
    last = m.index + whole.length;
  }
  out.push(text.slice(last));
  return <>{out}</>;
}

export function Prose({ body }: { body: string }) {
  const blocks = body.replace(/\r\n/g, "\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className="prose">
      {blocks.map((b, i) => {
        if (b.startsWith("## ")) return <h2 key={i}><Linked text={b.slice(3)} /></h2>;
        if (b.startsWith("> ")) return <blockquote key={i}><Linked text={b.replace(/^> ?/gm, "")} /></blockquote>;
        return (
          <p key={i} style={{ whiteSpace: "pre-line" }}>
            <Linked text={b} />
          </p>
        );
      })}
    </div>
  );
}

export function LockedNote({ count, logged }: { count: number; logged: boolean }) {
  if (!count) return null;
  return (
    <div className="locked-note">
      <Icon name="lock" />
      <span>
        <strong>
          {count} {count > 1 ? "conteúdos restritos" : "conteúdo restrito"}
        </strong>{" "}
        {logged ? (
          "para graus ou entidades acima do seu acesso."
        ) : (
          <>
            — <Link href="/entrar">entre na Área do Irmão</Link> para ver o que o seu grau permite.
          </>
        )}
      </span>
    </div>
  );
}
