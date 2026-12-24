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
> & { authorName: string; coverUrl?: string | null };

export function PostCard({ p }: { p: PostCardData }) {
  return (
    <Link className="card" href={`/blog/${p.slug}`}>
      {p.coverUrl ? (
        <span className="cover r169">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.coverUrl} alt="" loading="lazy" />
        </span>
      ) : (
        <span className="ph r169 noimg">
          <Icon name="doc" size={32} />
        </span>
      )}
      <span className="body">
        <span className="meta">
          <span className="eyebrow">{p.category}</span>
          <VisBadge entity={p.entity} visibility={p.visibility} />
        </span>
        <h3>{p.title}</h3>
        {p.excerpt && <span className="muted" style={{ fontSize: 14, lineHeight: 1.5 }}>{p.excerpt}</span>}
        <span className="meta" style={{ marginTop: "auto" }}>
          {formatDate(p.publishedAt)} · {p.authorName} <EntityBadge entity={p.entity} />
        </span>
      </span>
    </Link>
  );
}

/** Renderiza o texto do post: "## " subtítulo, "> " citação, linha em branco separa parágrafos. Sem HTML. */
export function Prose({ body }: { body: string }) {
  const blocks = body.replace(/\r\n/g, "\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className="prose">
      {blocks.map((b, i) => {
        if (b.startsWith("## ")) return <h2 key={i}>{b.slice(3)}</h2>;
        if (b.startsWith("> ")) return <blockquote key={i}>{b.replace(/^> ?/gm, "")}</blockquote>;
        return (
          <p key={i} style={{ whiteSpace: "pre-line" }}>
            {b}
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
