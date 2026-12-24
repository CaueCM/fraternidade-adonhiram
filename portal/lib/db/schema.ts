import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { CATEGORIES, ENTITY_IDS, ROLES } from "../entities";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());
const createdAt = () =>
  integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`);
const updatedAt = () =>
  integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`)
    .$onUpdate(() => new Date());

/** Membros das três entidades. Só quem está aqui, ativo, consegue entrar. */
export const members = sqliteTable(
  "members",
  {
    id: id(),
    name: text("name").notNull(),
    /** E-mail da conta Google usada no login, sempre em minúsculas. */
    email: text("email").notNull().unique(),
    entity: text("entity", { enum: ENTITY_IDS }).notNull(),
    /** Grau/nível dentro da entidade (Loja: 1 Aprendiz, 2 Companheiro, 3 Mestre). */
    level: integer("level").notNull().default(1),
    role: text("role", { enum: ROLES }).notNull().default("membro"),
    status: text("status", { enum: ["ativo", "inativo"] }).notNull().default("ativo"),
    cim: text("cim"),
    cargo: text("cargo"),
    phone: text("phone"),
    /** AAAA-MM-DD */
    birthday: text("birthday"),
    lastLoginAt: integer("last_login_at", { mode: "timestamp" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("members_entity_idx").on(t.entity)],
);

/** Familiares do membro (esposa/cunhada, filhos...), para contato e aniversários. */
export const familyMembers = sqliteTable(
  "family_members",
  {
    id: id(),
    memberId: text("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    relation: text("relation").notNull(),
    phone: text("phone"),
    birthday: text("birthday"),
    createdAt: createdAt(),
  },
  (t) => [index("family_member_idx").on(t.memberId)],
);

export const posts = sqliteTable(
  "posts",
  {
    id: id(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull().default(""),
    /** Texto simples: "## " subtítulo, "> " citação, linha em branco separa parágrafos. */
    body: text("body").notNull().default(""),
    category: text("category", { enum: CATEGORIES }).notNull(),
    entity: text("entity", { enum: ENTITY_IDS }).notNull(),
    /** 0 = público; N = membros da entidade com nível >= N. */
    visibility: integer("visibility").notNull().default(0),
    featured: integer("featured", { mode: "boolean" }).notNull().default(false),
    status: text("status", { enum: ["rascunho", "revisao", "publicado"] })
      .notNull()
      .default("rascunho"),
    coverUrl: text("cover_url"),
    authorId: text("author_id")
      .notNull()
      .references(() => members.id),
    publishedAt: integer("published_at", { mode: "timestamp" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("posts_status_idx").on(t.status, t.publishedAt)],
);

export type Member = typeof members.$inferSelect;
export type FamilyMember = typeof familyMembers.$inferSelect;
export type Post = typeof posts.$inferSelect;

/** Imagens (carrossel) e arquivos anexos de um post. O arquivo fica no Vercel Blob (privado). */
export const postMedia = sqliteTable(
  "post_media",
  {
    id: id(),
    postId: text("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: ["imagem", "arquivo"] }).notNull(),
    /** Caminho no Blob (ou em .uploads/ no desenvolvimento). */
    pathname: text("pathname").notNull().unique(),
    name: text("name").notNull(),
    contentType: text("content_type").notNull(),
    size: integer("size").notNull(),
    caption: text("caption").notNull().default(""),
    position: integer("position").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index("post_media_post_idx").on(t.postId, t.position)],
);

export type PostMedia = typeof postMedia.$inferSelect;
