"use client";

import Link from "next/link";
import { useActionState, useCallback, useState } from "react";
import { savePost } from "@/app/admin/posts/actions";
import { CATEGORIES, ENTITIES, visibilityLabel, type EntityId } from "@/lib/entities";
import type { Post } from "@/lib/db/schema";
import type { MediaItem } from "@/lib/media";
import { MediaUploader } from "./media-uploader";

export function PostForm({
  post,
  entities,
  publishable,
  media = [],
  uploadPrefix,
  storage,
}: {
  post?: Post;
  entities: EntityId[];
  /** Entidades em que o usuário publica direto, sem revisão. */
  publishable: EntityId[];
  media?: (MediaItem & { id: string })[];
  uploadPrefix: string;
  storage: "blob" | "local";
}) {
  const [state, action, pending] = useActionState(savePost, undefined);
  const [entity, setEntity] = useState<EntityId>(post?.entity ?? entities[0]);
  const canPub = publishable.includes(entity);
  const [uploading, setUploading] = useState(false);
  const onBusy = useCallback((b: boolean) => setUploading(b), []);
  const visOptions = [0, ...ENTITIES[entity].levels.map((l) => l.value)];

  return (
    <form action={action} className="editor">
      {post && <input type="hidden" name="id" value={post.id} />}
      <div className="form">
        {state?.error && (
          <div className="flash err" role="alert">
            {state.error}
          </div>
        )}
        <div className="field">
          <label htmlFor="title">Título</label>
          <input id="title" name="title" type="text" required defaultValue={post?.title} />
        </div>
        <div className="field">
          <label htmlFor="excerpt">Resumo</label>
          <input id="excerpt" name="excerpt" type="text" maxLength={300} defaultValue={post?.excerpt} />
          <span className="hint">Uma ou duas frases que aparecem no card do blog.</span>
        </div>
        <div className="field">
          <label htmlFor="body">Texto</label>
          <textarea id="body" name="body" required rows={18} defaultValue={post?.body} />
          <span className="hint">
            Deixe uma linha em branco entre parágrafos. Comece a linha com <code>## </code> para um subtítulo e com{" "}
            <code>&gt; </code> para uma citação.
          </span>
        </div>
        <MediaUploader initial={media} prefix={uploadPrefix} storage={storage} onBusyChange={onBusy} />
      </div>

      <aside className="form" style={{ alignContent: "start" }}>
        <div className="field">
          <label htmlFor="entity">Entidade</label>
          <select id="entity" name="entity" value={entity} onChange={(e) => setEntity(e.target.value as EntityId)}>
            {entities.map((e) => (
              <option key={e} value={e}>
                {ENTITIES[e].short}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="category">Categoria</label>
          <select id="category" name="category" defaultValue={post?.category ?? "Trabalhos"}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <fieldset key={entity}>
          <legend>Quem pode ver</legend>
          {visOptions.map((n) => (
            <label className="radio" key={n}>
              <input type="radio" name="visibility" value={n} defaultChecked={(post?.entity === entity ? post.visibility : 0) === n} />
              <span>
                {visibilityLabel(entity, n)}
                <small>{n === 0 ? "Qualquer visitante do site" : `Membros de ${ENTITIES[entity].short} com este acesso`}</small>
              </span>
            </label>
          ))}
        </fieldset>
        <div className="field">
          <label htmlFor="status">Situação</label>
          <select id="status" name="status" key={`s-${entity}`} defaultValue={post?.status === "publicado" && !canPub ? "revisao" : (post?.status ?? "rascunho")}>
            <option value="rascunho">Rascunho</option>
            <option value="revisao">Enviar para revisão</option>
            {canPub && <option value="publicado">Publicado</option>}
          </select>
          {!canPub && <span className="hint">Um administrador da entidade revisa e publica.</span>}
        </div>
        {canPub && (
          <label className="radio">
            <input type="checkbox" name="featured" className="check" defaultChecked={post?.featured} />
            <span>
              Destaque na página inicial
              <small>Aparece no carrossel (fase 2).</small>
            </span>
          </label>
        )}
        <button className="btn pri" type="submit" disabled={pending || uploading}>
          {pending ? "Salvando…" : uploading ? "Aguardando envio…" : "Salvar"}
        </button>
        <Link className="btn sec" href="/admin/posts">
          Cancelar
        </Link>
      </aside>
    </form>
  );
}
