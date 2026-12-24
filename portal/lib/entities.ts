// Entidades do portal e seus níveis de acesso.
// Nível 0 é sempre "Público". Os demais são cumulativos (cascata).

export const ENTITY_IDS = ["adonhiram", "frafem", "damasco"] as const;
export type EntityId = (typeof ENTITY_IDS)[number];

export type Entity = {
  id: EntityId;
  name: string;
  short: string;
  kind: string;
  logo: string | null;
  mono: string;
  /** Níveis de membro (sem o 0 = Público). */
  levels: { value: number; label: string }[];
};

export const ENTITIES: Record<EntityId, Entity> = {
  adonhiram: {
    id: "adonhiram",
    name: "Fraternidade Adonhiram",
    short: "Adonhiram",
    kind: "A Loja",
    logo: "/img/aguia.jpg",
    mono: "FA",
    levels: [
      { value: 1, label: "Aprendiz" },
      { value: 2, label: "Companheiro" },
      { value: 3, label: "Mestre" },
    ],
  },
  frafem: {
    id: "frafem",
    name: "Fraternidade Feminina Cruzeiro do Sul",
    short: "Frafem",
    kind: "Fraternidade Feminina",
    logo: "/img/frafem.png",
    mono: "FF",
    levels: [{ value: 1, label: "Fraterna" }],
  },
  damasco: {
    id: "damasco",
    name: "Associação Beneficente Estrada de Damasco",
    short: "Estrada de Damasco",
    kind: "Associação",
    logo: "/img/damasco.jpg",
    mono: "ED",
    levels: [{ value: 1, label: "Sócio" }],
  },
};

export function isEntityId(v: unknown): v is EntityId {
  return typeof v === "string" && (ENTITY_IDS as readonly string[]).includes(v);
}

export function maxLevel(entity: EntityId): number {
  const l = ENTITIES[entity].levels;
  return l[l.length - 1].value;
}

export function levelLabel(entity: EntityId, level: number): string {
  if (level === 0) return "Público";
  return ENTITIES[entity].levels.find((l) => l.value === level)?.label ?? `Nível ${level}`;
}

/** Rótulo do público de um post: "Público", "Aprendiz e acima", "Mestres", "Fraternas"... */
export function visibilityLabel(entity: EntityId, visibility: number): string {
  if (visibility === 0) return "Público";
  const label = levelLabel(entity, visibility);
  return visibility < maxLevel(entity) ? `${label} e acima` : label;
}

export const ROLES = ["membro", "autor", "admin", "master"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  membro: "Membro",
  autor: "Autor",
  admin: "Admin da entidade",
  master: "Admin master",
};

export const CATEGORIES = [
  "Trabalhos",
  "Informes GOB",
  "Eventos",
  "História",
  "Beneficência",
  "Notícias",
  "Atas",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const RELATIONS = ["Esposa", "Esposo", "Filho(a)", "Mãe", "Pai", "Outro"] as const;
