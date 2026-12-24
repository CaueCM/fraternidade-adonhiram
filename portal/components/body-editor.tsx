"use client";

import { useRef, useState } from "react";

/** Campo de texto do post com barra de formatação: subtítulo, citação e link. */
export function BodyEditor({ defaultValue }: { defaultValue?: string }) {
  const area = useRef<HTMLTextAreaElement>(null);
  const sel = useRef({ start: 0, end: 0 });
  const [linkOpen, setLinkOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [err, setErr] = useState<string | null>(null);

  function replace(start: number, end: number, text: string, cursor = start + text.length) {
    const el = area.current!;
    el.focus();
    el.setRangeText(text, start, end, "end");
    el.setSelectionRange(cursor, cursor);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }

  /** Transforma o parágrafo onde está o cursor em subtítulo ou citação. */
  function block(prefix: "## " | "> ") {
    const el = area.current!;
    const v = el.value;
    const { selectionStart: s, selectionEnd: e } = el;
    const start = v.lastIndexOf("\n", s - 1) + 1;
    const endIdx = v.indexOf("\n", e);
    const end = endIdx === -1 ? v.length : endIdx;
    const line = v.slice(start, end).replace(/^(## |> )/, "");
    const text = line || (prefix === "## " ? "Subtítulo" : "Citação");
    // Garante linha em branco antes e depois, para virar um bloco separado.
    const before = start > 0 && v.slice(0, start).trim() && !v.slice(0, start).endsWith("\n\n") ? "\n" : "";
    const after = end < v.length && !v.slice(end).startsWith("\n\n") ? "\n" : "";
    replace(start, end, `${before}${prefix}${text}${after}`, start + before.length + prefix.length + text.length);
    if (!line) el.setSelectionRange(start + before.length + prefix.length, start + before.length + prefix.length + text.length);
  }

  function openLink() {
    const el = area.current!;
    sel.current = { start: el.selectionStart, end: el.selectionEnd };
    setLabel(el.value.slice(el.selectionStart, el.selectionEnd).trim());
    setUrl("");
    setErr(null);
    setLinkOpen(true);
  }

  function insertLink() {
    let href = url.trim();
    if (!href) return setErr("Cole o endereço do link.");
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(href)) href = `mailto:${href}`;
    else if (!/^(https?:\/\/|mailto:|tel:)/i.test(href)) href = `https://${href}`;
    try {
      if (href.startsWith("http")) {
        const u = new URL(href);
        if (!u.hostname.includes(".")) throw new Error();
      }
    } catch {
      return setErr("Este endereço não parece válido.");
    }
    const text = (label.trim() || href.replace(/^(https?:\/\/|mailto:|tel:)/i, "")).replace(/[[\]]/g, "");
    setLinkOpen(false);
    replace(sel.current.start, sel.current.end, `[${text}](${href})`);
  }

  return (
    <div className="field">
      <label htmlFor="body">Texto</label>
      <div className="rte">
        <div className="rte-bar" role="toolbar" aria-label="Formatação do texto">
          <button type="button" onClick={() => block("## ")} title="Transforma a linha em subtítulo">
            <strong>T</strong> Subtítulo
          </button>
          <button type="button" onClick={() => block("> ")} title="Transforma a linha em citação">
            <span aria-hidden="true">❝</span> Citação
          </button>
          <button type="button" onClick={openLink} aria-expanded={linkOpen} title="Adiciona um link">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
              <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
            </svg>
            Link
          </button>
        </div>
        {linkOpen && (
          <div
            className="rte-link"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                insertLink();
              }
              if (e.key === "Escape") setLinkOpen(false);
            }}
          >
            <div className="field">
              <label htmlFor="link-url">Endereço</label>
              <input id="link-url" type="text" inputMode="url" placeholder="https://… ou e-mail" value={url} onChange={(e) => setUrl(e.target.value)} autoFocus />
            </div>
            <div className="field">
              <label htmlFor="link-label">Texto do link</label>
              <input id="link-label" type="text" placeholder="Ex.: Inscrições abertas" value={label} onChange={(e) => setLabel(e.target.value)} />
            </div>
            {err && <span className="err-txt">{err}</span>}
            <div className="row-actions">
              <button type="button" className="btn pri sm" onClick={insertLink}>Inserir link</button>
              <button type="button" className="btn sec sm" onClick={() => setLinkOpen(false)}>Cancelar</button>
            </div>
          </div>
        )}
        <textarea ref={area} id="body" name="body" required rows={18} defaultValue={defaultValue} />
      </div>
      <span className="hint">
        Deixe uma linha em branco entre parágrafos. Endereços colados no texto (https://… ou www.…) também viram links.
      </span>
    </div>
  );
}
