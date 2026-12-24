import type { UserRole } from "@/types/models";

const AREA: Record<UserRole, string> = { CUSTOMER: "/app", PROVIDER: "/provider", ADMIN: "/admin" };

/**
 * Where to go after signing in, from a `?next=` link. Only a path in the signed-in role's own area
 * is followed ("/app…" for a customer), so the link can't lead to another site or another role's pages.
 */
export function safeNext(next: string | null | undefined, role: UserRole | null): string | null {
  if (!next || !role) return null;
  const area = AREA[role];
  if (!area) return null;
  return next === area || next.startsWith(`${area}/`) || next.startsWith(`${area}?`) ? next : null;
}
