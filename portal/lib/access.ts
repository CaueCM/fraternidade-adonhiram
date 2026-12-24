// Regras de acesso, num lugar só. Toda página e toda Server Action passa por aqui.
import { and, eq, lte, or, type SQL } from "drizzle-orm";
import { posts, type Member, type Post } from "./db/schema";
import { maxLevel, type EntityId, type Role } from "./entities";

export type Viewer = Pick<Member, "id" | "name" | "email" | "entity" | "level" | "role">;

const isMaster = (v: Viewer | null) => v?.role === "master";
const isEntityAdmin = (v: Viewer | null, entity: EntityId) =>
  isMaster(v) || (v?.role === "admin" && v.entity === entity);

/** Nível efetivo do leitor numa entidade: admin vê tudo da própria entidade. */
function effectiveLevel(v: Viewer, entity: EntityId): number {
  if (v.entity !== entity) return 0;
  return v.role === "admin" ? maxLevel(entity) : v.level;
}

/** Pode ler este post (independente do status)? Cascata por grau dentro da entidade. */
export function canRead(v: Viewer | null, p: Pick<Post, "entity" | "visibility">): boolean {
  if (p.visibility === 0) return true;
  if (!v) return false;
  if (isMaster(v)) return true;
  return effectiveLevel(v, p.entity) >= p.visibility;
}

/** Condição SQL equivalente a canRead, para listagens. */
export function readableWhere(v: Viewer | null): SQL | undefined {
  if (isMaster(v)) return undefined;
  const pub = eq(posts.visibility, 0);
  if (!v) return pub;
  return or(pub, and(eq(posts.entity, v.entity), lte(posts.visibility, effectiveLevel(v, v.entity))));
}

// ---- Membros ----

export function canManageMembers(v: Viewer | null): boolean {
  return v?.role === "admin" || isMaster(v);
}

/** Pode criar/editar um membro desta entidade com este perfil? */
export function canManageMember(
  v: Viewer | null,
  target: { entity: EntityId; role: Role },
): boolean {
  if (isMaster(v)) return true;
  return isEntityAdmin(v, target.entity) && target.role !== "master";
}

export function assignableRoles(v: Viewer | null): Role[] {
  return isMaster(v) ? ["membro", "autor", "admin", "master"] : ["membro", "autor", "admin"];
}

export function manageableEntities(v: Viewer | null): EntityId[] {
  if (isMaster(v)) return ["adonhiram", "frafem", "damasco"];
  return v && v.role === "admin" ? [v.entity] : [];
}

// ---- Posts ----

export function canWrite(v: Viewer | null): boolean {
  return v?.role === "autor" || v?.role === "admin" || isMaster(v);
}

/** Pode publicar direto (sem revisão) nesta entidade? */
export function canPublish(v: Viewer | null, entity: EntityId): boolean {
  return isEntityAdmin(v, entity);
}

/** Pode editar este post? Admin: posts da entidade. Autor: os próprios que ainda não foram publicados. */
export function canEditPost(v: Viewer | null, p: Pick<Post, "entity" | "authorId" | "status">): boolean {
  if (!v) return false;
  if (isEntityAdmin(v, p.entity)) return true;
  return v.role === "autor" && p.authorId === v.id && p.status !== "publicado";
}

/** Entidades em que o usuário pode criar posts. */
export function writableEntities(v: Viewer | null): EntityId[] {
  if (isMaster(v)) return ["adonhiram", "frafem", "damasco"];
  return canWrite(v) && v ? [v.entity] : [];
}
