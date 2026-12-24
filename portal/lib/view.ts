import "server-only";
import { cookies } from "next/headers";
import { isEntityId, type EntityId } from "./entities";

/** Cookie com a aba de entidade escolhida no topo do site. */
export const VIEW_COOKIE = "entidade";

/** Entidade que filtra o site inteiro, ou null para "Todas". */
export async function getView(): Promise<EntityId | null> {
  const v = (await cookies()).get(VIEW_COOKIE)?.value;
  return isEntityId(v) ? v : null;
}
