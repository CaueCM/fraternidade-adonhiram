"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

export type NavItem = { href: string; label: string };

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** Menu do cabeçalho: links na barra (desktop) e menu sanfona com botão (celular). */
export function HeaderNav({
  items,
  brand,
  mobileExtra,
}: {
  items: NavItem[];
  brand: ReactNode;
  /** Conteúdo extra no fim do menu do celular (conta, sair, entrar). */
  mobileExtra: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);


  return (
    <header className={`site${open ? " open" : ""}`}>
      <div className="wrap bar">
        {brand}
        <nav className="main" aria-label="Principal">
          {items.map((i) => (
            <Link key={i.href} href={i.href} aria-current={isActive(pathname, i.href) ? "page" : undefined}>
              {i.label}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          className="menu-btn"
          aria-expanded={open}
          aria-controls="menu-celular"
          aria-label={open ? "Fechar menu" : "Abrir menu"}
          onClick={() => setOpen((o) => !o)}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>
      <nav className="mobile" id="menu-celular" aria-label="Menu" onClick={(e) => {
        // Fecha o menu ao tocar num link.
        if ((e.target as HTMLElement).closest("a")) setOpen(false);
      }}>
        {items.map((i) => (
          <Link key={i.href} href={i.href} aria-current={isActive(pathname, i.href) ? "page" : undefined}>
            {i.label}
          </Link>
        ))}
        {mobileExtra}
      </nav>
      <div className="checker" style={{ height: 8 }} />
    </header>
  );
}
