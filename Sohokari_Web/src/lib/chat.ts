const INQUIRY_PREFIX = "inq_";

/**
 * Who a chat message goes to: the other person on the booking. An inquiry's id
 * ("inq_<customerId>_<providerUserId>") names both people.
 *
 * Null when it can't be told yet, and for a customer when the booking has no providerUserId
 * (a backend not yet redeployed): the caller then falls back to the conversation list.
 */
export function chatPartnerId(
  bookingId: string,
  userId: string | null,
  booking?: { customerId: string; providerUserId?: string | null } | null,
): string | null {
  if (!userId) return null;
  if (bookingId.startsWith(INQUIRY_PREFIX)) {
    const [, customerId, providerUserId] = bookingId.split("_");
    if (userId === customerId) return providerUserId || null;
    if (userId === providerUserId) return customerId || null;
    return null;
  }
  if (!booking) return null;
  return userId === booking.customerId ? (booking.providerUserId ?? null) : booking.customerId;
}

/** Adds a live message to the list when it belongs to this chat and isn't there yet. */
export function mergeIncoming<T extends { messageId: string; bookingId: string }>(
  list: T[],
  incoming: T,
  bookingId: string,
): T[] {
  if (incoming.bookingId !== bookingId) return list;
  if (list.some((m) => m.messageId === incoming.messageId)) return list;
  return [...list, incoming];
}

/** The chat's heading: the other person's name, so a provider sees the customer's and a customer the provider's. */
export function chatTitle(
  booking: { providerName?: string | null; customerName?: string | null } | undefined,
  role: string | null | undefined,
  fallbackId: string,
  conversationName?: string | null,
): string {
  const other = role === "PROVIDER" ? booking?.customerName : booking?.providerName;
  return other || conversationName || fallbackId;
}
