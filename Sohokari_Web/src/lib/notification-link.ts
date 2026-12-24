import type { UserRole } from "@/types/models";

const AREA: Partial<Record<UserRole, string>> = { CUSTOMER: "/app", PROVIDER: "/provider" };

/**
 * The page a notification opens, in the signed-in role's own area. Null when it has nowhere to go:
 * an unknown type, an older alert with no reference, or a review alert (its reference is the review's id).
 */
export function notificationHref(
  n: { type: string; referenceId?: string | null },
  role: UserRole | null,
): string | null {
  const area = role ? AREA[role] : undefined;
  if (!area) return null;
  if (n.type === "VERIFICATION_APPROVED" || n.type === "VERIFICATION_REJECTED") {
    return role === "PROVIDER" ? "/provider/verification" : null;
  }
  const ref = n.referenceId?.trim();
  if (!ref) return null;
  if (n.type.startsWith("BOOKING_")) return `${area}/bookings/${ref}`;
  if (n.type === "NEW_MESSAGE") return `${area}/chat/${ref}`;
  return null;
}
