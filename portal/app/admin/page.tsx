import { redirect } from "next/navigation";
import { canManageMembers } from "@/lib/access";
import { requireViewer } from "@/lib/session";

export default async function AdminHome() {
  const v = await requireViewer();
  redirect(canManageMembers(v) ? "/admin/membros" : "/admin/posts");
}
