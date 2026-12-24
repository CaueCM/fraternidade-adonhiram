import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { devLoginEnabled, signIn } from "@/auth";
import { Icon } from "@/components/icon";
import { db } from "@/lib/db";
import { members } from "@/lib/db/schema";
import { ENTITIES, levelLabel, ROLE_LABELS } from "@/lib/entities";
import { getViewer } from "@/lib/session";

export const metadata: Metadata = { title: "Área do Irmão" };

const ERRORS: Record<string, string> = {
  "nao-cadastrado":
    "Este e-mail não está cadastrado ou está inativo. Peça ao secretário da sua entidade para cadastrar o seu Gmail.",
  "nao-verificado": "O Google não confirmou este e-mail. Use uma conta Google verificada.",
};

export default async function EntrarPage({ searchParams }: PageProps<"/entrar">) {
  if (await getViewer()) redirect("/");
  const sp = await searchParams;
  const erro = typeof sp.erro === "string" ? sp.erro : typeof sp.error === "string" ? "falha" : null;

  async function entrarGoogle() {
    "use server";
    await signIn("google", { redirectTo: "/" });
  }

  async function entrarDev(formData: FormData) {
    "use server";
    if (!devLoginEnabled) return;
    await signIn("dev", { email: String(formData.get("email") ?? ""), redirectTo: "/" });
  }

  const devMembers = devLoginEnabled
    ? await db.select().from(members).where(eq(members.status, "ativo")).orderBy(asc(members.entity), asc(members.name))
    : [];

  return (
    <div className="login">
      <div className="panel">
        <div className="checker" style={{ height: 8 }} />
        <div className="in">
          <span className="ico gold">
            <Icon name="lock" size={22} />
          </span>
          <h1 className="serif" style={{ fontSize: 24, margin: 0 }}>
            Área do Irmão
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            Entre com a conta Google (Gmail) que o secretário cadastrou para você. Não há cadastro aberto.
          </p>
          {erro && <div className="flash err">{ERRORS[erro] ?? "Não foi possível entrar. Tente de novo."}</div>}
          <form action={entrarGoogle}>
            <button className="google-btn" type="submit">
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.8 6C12.4 13.7 17.7 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.4 5.7c4.3-4 6.9-9.9 6.9-17.2z" />
                <path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.8-6A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.7l7.9-6z" />
                <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.2-13.5-10l-7.9 6C6.5 42.6 14.6 48 24 48z" />
              </svg>
              Entrar com Google
            </button>
          </form>

          {devLoginEnabled && (
            <form action={entrarDev} className="devbox">
              <strong style={{ fontSize: 14 }}>Modo desenvolvimento — entrar como:</strong>
              <select className="select" name="email" aria-label="Membro" required>
                {devMembers.map((m) => (
                  <option key={m.id} value={m.email}>
                    {m.name} — {ENTITIES[m.entity].short}, {levelLabel(m.entity, m.level)}, {ROLE_LABELS[m.role]}
                  </option>
                ))}
              </select>
              <button className="btn sec sm" type="submit">
                Entrar sem Google
              </button>
              <span className="help">Este bloco não aparece em produção.</span>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
