// Cria o primeiro admin master (BOOTSTRAP_MASTER_EMAIL).
// Com --demo, adiciona membros e posts fictícios para testar a cascata de acesso.
import { eq } from "drizzle-orm";
import { db } from "../lib/db";
import { familyMembers, members, posts } from "../lib/db/schema";

const demo = process.argv.includes("--demo");

async function upsertMember(m: typeof members.$inferInsert) {
  const email = m.email.toLowerCase();
  const [found] = await db.select().from(members).where(eq(members.email, email));
  if (found) return found;
  const [created] = await db.insert(members).values({ ...m, email }).returning();
  console.log(`+ ${created.name} <${created.email}> (${created.entity}, ${created.role})`);
  return created;
}

const masterEmail = process.env.BOOTSTRAP_MASTER_EMAIL;
if (masterEmail) {
  await upsertMember({
    name: process.env.BOOTSTRAP_MASTER_NAME || "Administrador",
    email: masterEmail,
    entity: "adonhiram",
    level: 3,
    role: "master",
  });
} else if (!demo) {
  console.log("Defina BOOTSTRAP_MASTER_EMAIL no .env.local para criar o primeiro admin.");
}

if (demo) {
  const D = (n: string, e: string, x: Partial<typeof members.$inferInsert>) =>
    upsertMember({ name: n, email: `${e}@exemplo.com`, entity: "adonhiram", level: 1, ...x });
  const master = await D("Antônio Ribeiro (demo)", "master", { level: 3, role: "master", cargo: "Venerável Mestre" });
  const admin = await D("Marcelo Siqueira (demo)", "admin", { level: 3, role: "admin", cargo: "Secretário" });
  const mestre = await D("José Fontana (demo)", "mestre", { level: 3, role: "autor", cargo: "Orador" });
  await D("Paulo Duarte (demo)", "companheiro", { level: 2, role: "autor" });
  await D("Rafael Couto (demo)", "aprendiz", { level: 1 });
  const fraterna = await D("Helena Prado (demo)", "fraterna", { entity: "frafem", role: "admin", cargo: "Presidente" });
  const socio = await D("Ricardo Tavares (demo)", "socio", { entity: "damasco", role: "admin", cargo: "Presidente" });

  const fam = await db.select().from(familyMembers).where(eq(familyMembers.memberId, mestre.id));
  if (!fam.length) {
    await db.insert(familyMembers).values({ memberId: mestre.id, name: "Márcia Fontana", relation: "Esposa", birthday: "1972-11-27" });
  }

  const existing = await db.select({ id: posts.id }).from(posts).limit(1);
  if (!existing.length) {
    const now = Date.now();
    const day = 86_400_000;
    const body =
      "Texto de exemplo para testar o portal.\n\n## Um subtítulo\n\nCada parágrafo fica separado por uma linha em branco.\n\n> Uma citação em destaque.\n\nFim do texto de exemplo.";
    const P = (slug: string, title: string, x: Partial<typeof posts.$inferInsert>, ago: number) => ({
      slug, title, body, excerpt: "Post de demonstração.", category: "Notícias" as const,
      entity: "adonhiram" as const, visibility: 0, status: "publicado" as const,
      authorId: admin.id, publishedAt: new Date(now - ago * day), ...x,
    });
    await db.insert(posts).values([
      P("informe-semanal-gob", "Informe semanal do GOB", { category: "Informes GOB", featured: true }, 1),
      P("silencio-instrumento-de-trabalho", "O silêncio como instrumento de trabalho", { category: "Trabalhos", visibility: 1, authorId: mestre.id }, 3),
      P("trabalho-de-companheiro", "Trabalho do grau de Companheiro", { category: "Trabalhos", visibility: 2, authorId: mestre.id }, 5),
      P("trabalho-de-mestre", "Trabalho do grau de Mestre", { category: "Trabalhos", visibility: 3, authorId: master.id }, 7),
      P("rascunho-em-revisao", "Trabalho aguardando revisão", { category: "Trabalhos", visibility: 1, status: "revisao", publishedAt: null, authorId: mestre.id }, 0),
      P("campanha-do-agasalho", "Campanha do agasalho", { entity: "frafem", category: "Beneficência", authorId: fraterna.id }, 4),
      P("pauta-da-diretoria-frafem", "Pauta da Diretoria — só fraternas", { entity: "frafem", visibility: 1, authorId: fraterna.id }, 6),
      P("natal-solidario", "Natal solidário", { entity: "damasco", category: "Beneficência", authorId: socio.id }, 8),
      P("prestacao-de-contas", "Prestação de contas — só sócios", { entity: "damasco", visibility: 1, authorId: socio.id }, 9),
    ]);
    console.log("+ 9 posts de demonstração");
  }
}
console.log("Seed concluído.");
