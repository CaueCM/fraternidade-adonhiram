"use client";

import { useEffect, useRef, useState } from "react";

export type Slide = { src: string; caption: string; alt: string };

/** Carrossel de imagens: arrasta com o dedo, setas, pontos e teclado. */
export function Carousel({ slides }: { slides: Slide[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => setIndex(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const go = (n: number) => {
    const el = track.current;
    if (!el) return;
    const to = (n + slides.length) % slides.length;
    el.scrollTo({ left: to * el.clientWidth, behavior: "smooth" });
  };

  if (slides.length === 1) {
    const s = slides[0];
    return (
      <figure className="carousel single">
        <a href={s.src} target="_blank" rel="noopener">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.src} alt={s.alt} />
        </a>
        {s.caption && <figcaption>{s.caption}</figcaption>}
      </figure>
    );
  }

  return (
    <section
      className="carousel"
      aria-roledescription="carrossel"
      aria-label="Imagens do post"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(index + 1);
        if (e.key === "ArrowLeft") go(index - 1);
      }}
    >
      <div className="g-track" ref={track} tabIndex={0}>
        {slides.map((s, n) => (
          <figure key={s.src} className="g-slide" aria-roledescription="slide" aria-label={`${n + 1} de ${slides.length}`}>
            <a href={s.src} target="_blank" rel="noopener" tabIndex={-1}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.src} alt={s.alt} loading={n === 0 ? "eager" : "lazy"} />
            </a>
          </figure>
        ))}
      </div>
      <button type="button" className="g-nav prev" onClick={() => go(index - 1)} aria-label="Imagem anterior">‹</button>
      <button type="button" className="g-nav next" onClick={() => go(index + 1)} aria-label="Próxima imagem">›</button>
      <div className="g-foot">
        <span className="g-cap">{slides[index]?.caption}</span>
        <span className="g-count">{index + 1} / {slides.length}</span>
      </div>
      <div className="g-dots">
        {slides.map((s, n) => (
          <button key={s.src} type="button" aria-label={`Ir para a imagem ${n + 1}`} aria-current={n === index ? "true" : undefined} onClick={() => go(n)} />
        ))}
      </div>
    </section>
  );
}
