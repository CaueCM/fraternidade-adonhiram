import type { Metadata } from "next";
import { Cinzel, Inter } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { ENTITIES } from "@/lib/entities";
import { getView } from "@/lib/view";
import "./globals.css";

const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin"], weight: ["500", "600", "700"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Fraternidade Adonhiram", template: "%s — Fraternidade Adonhiram" },
  description: "Portal da A.R.L.S. Fraternidade Adonhiram nº 2503 e entidades coirmãs.",
  icons: { icon: "/img/aguia.jpg" },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const view = await getView();
  return (
    <html lang="pt-BR" className={`${cinzel.variable} ${inter.variable}`}>
      <body data-ent={view ?? undefined}>
        <a className="skip" href="#conteudo">
          Pular para o conteúdo
        </a>
        <SiteHeader />
        <main id="conteudo">{children}</main>
        <footer className="site">
          <div className="wrap">
            <div>
              <h2>A.R.L.S. Fraternidade Adonhiram nº 2503</h2>
              <p style={{ margin: 0, lineHeight: 1.7 }}>
                Rua Pedro Américo, 146 — Parque das Américas
                <br />
                Praia Grande · SP · GOB-SP · GOB
              </p>
              <p style={{ margin: "12px 0 0" }}>
                Contato:{" "}
                <a href="mailto:fraternidadeadonhiram@gmail.com" style={{ overflowWrap: "anywhere" }}>
                  fraternidadeadonhiram@gmail.com
                </a>
              </p>
            </div>
            <div>
              <h2>Entidades</h2>
              {Object.values(ENTITIES).map((e) => (
                <a key={e.id} href={`/ver?e=${e.id}&volta=/`} style={{ display: "block", padding: "4px 0" }}>
                  {e.name}
                </a>
              ))}
            </div>
            <div>
              <h2>Links</h2>
              {[
                ["Grande Oriente do Brasil", "https://www.gob.org.br"],
                ["GOB-SP", "https://gobsp.org.br"],
                ["MetaGOB", "https://meta.gob.org.br"],
                ["Conecta GOB-SP", "https://gobsp.org.br/conecta/"],
              ].map(([label, href]) => (
                <a key={href} href={href} target="_blank" rel="noopener" style={{ display: "block", padding: "4px 0" }}>
                  {label}
                </a>
              ))}
              <a href="/privacidade" style={{ display: "block", padding: "4px 0" }}>
                Política de privacidade
              </a>
            </div>
          </div>
          <div className="legal">© Fraternidade Adonhiram nº 2503 · <a href="/privacidade">Privacidade</a></div>
        </footer>
      </body>
    </html>
  );
}
