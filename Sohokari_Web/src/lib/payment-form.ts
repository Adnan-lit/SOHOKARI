import type { PaymentMethod } from "@/api/payments";

export const PAYMENT_METHODS: readonly PaymentMethod[] = ["CASH", "BKASH", "NAGAD", "ROCKET"];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: "Cash",
  BKASH: "bKash",
  NAGAD: "Nagad",
  ROCKET: "Rocket",
};

/** The payment form's starting values: the provider's hourly rate, and the methods they take (all, if they named none). */
export function paymentDefaults(
  provider?: { hourlyRate?: number | null; acceptedPaymentMethods?: PaymentMethod[] | null } | null,
): { amount: string; methods: PaymentMethod[] } {
  const rate = provider?.hourlyRate;
  const methods = provider?.acceptedPaymentMethods;
  return {
    amount: rate != null && rate > 0 ? String(rate) : "",
    methods: methods && methods.length > 0 ? [...methods] : [...PAYMENT_METHODS],
  };
}
