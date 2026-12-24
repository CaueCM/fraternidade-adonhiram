import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isEntityId } from "@/lib/entities";
import { VIEW_COOKIE } from "@/lib/view";

/** Troca a aba de entidade: /ver?e=frafem&volta=/blog (sem "e" = Todas). */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const e = url.searchParams.get("e");
  const store = await cookies();
  if (isEntityId(e)) {
    store.set(VIEW_COOKIE, e, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  } else {
    store.delete(VIEW_COOKIE);
  }

  // Volta só para caminhos internos; um post aberto volta para a lista do blog.
  let back = url.searchParams.get("volta") ?? "/";
  if (!back.startsWith("/") || back.startsWith("//") || back.startsWith("/\\")) back = "/";
  if (back.startsWith("/blog/")) back = "/blog";
  if (back.startsWith("/ver")) back = "/";
  return NextResponse.redirect(new URL(back, url.origin), 303);
}
