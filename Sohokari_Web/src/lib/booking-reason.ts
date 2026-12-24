/** Why a booking ended: the provider's reason for rejecting it, or the reason given for cancelling it. */
export function bookingReason(b: {
  status: string;
  rejectionReason?: string | null;
  cancellationReason?: string | null;
}): { kind: "rejected" | "cancelled"; text: string } | null {
  if (b.status === "REJECTED") {
    const text = b.rejectionReason?.trim();
    return text ? { kind: "rejected", text } : null;
  }
  if (b.status === "CANCELLED") {
    const text = b.cancellationReason?.trim();
    return text ? { kind: "cancelled", text } : null;
  }
  return null;
}
