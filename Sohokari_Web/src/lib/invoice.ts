import type { UserRole } from "@/types/models";

/** Each role opens invoices in its own area: the customer area sends providers back to their dashboard. */
export function invoiceHref(role: UserRole | null, bookingId: string): string {
  return role === "PROVIDER" ? `/provider/bookings/${bookingId}/invoice` : `/app/bookings/${bookingId}/invoice`;
}

/** The dictionary key for an invoice page with no payment yet. */
export function noPaymentMessageKey(role: UserRole | null): string {
  return role === "PROVIDER" ? "invoice.notPaidYet" : "invoice.noPayment";
}
