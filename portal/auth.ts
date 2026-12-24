import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import type { Provider } from "next-auth/providers";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { members } from "@/lib/db/schema";

/** Login de desenvolvimento: só fora de produção e com DEV_LOGIN=1. */
export const devLoginEnabled =
  process.env.NODE_ENV !== "production" && process.env.DEV_LOGIN === "1";

async function activeMemberByEmail(email: string | null | undefined) {
  if (!email) return null;
  const [m] = await db
    .select()
    .from(members)
    .where(and(eq(members.email, email.trim().toLowerCase()), eq(members.status, "ativo")))
    .limit(1);
  return m ?? null;
}

const providers: Provider[] = [Google];
if (devLoginEnabled) {
  providers.push(
    Credentials({
      id: "dev",
      name: "Desenvolvimento",
      credentials: { email: { label: "E-mail" } },
      async authorize(c) {
        const m = await activeMemberByEmail(typeof c?.email === "string" ? c.email : null);
        return m ? { id: m.id, email: m.email, name: m.name } : null;
      },
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  providers,
  session: { strategy: "jwt" },
  pages: { signIn: "/entrar", error: "/entrar" },
  callbacks: {
    // Sem cadastro público: só entra quem o admin cadastrou e está ativo.
    async signIn({ user, account, profile }) {
      if (account?.provider === "google" && profile?.email_verified === false) {
        return "/entrar?erro=nao-verificado";
      }
      const m = await activeMemberByEmail(user.email);
      if (!m) return "/entrar?erro=nao-cadastrado";
      await db.update(members).set({ lastLoginAt: new Date() }).where(eq(members.id, m.id));
      return true;
    },
    async jwt({ token, user }) {
      if (user?.email) {
        const m = await activeMemberByEmail(user.email);
        if (m) token.memberId = m.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (typeof token.memberId === "string") {
        (session as typeof session & { memberId?: string }).memberId = token.memberId;
      }
      return session;
    },
  },
});
