import { expect, it } from "vitest";
import { paymentDefaults } from "./payment-form";

it("the provider's rate is the amount, and only their methods are offered", () => {
  expect(paymentDefaults({ hourlyRate: 450, acceptedPaymentMethods: ["BKASH"] })).toEqual({
    amount: "450",
    methods: ["BKASH"],
  });
});

it("with no rate and no methods, the amount is empty and every method is offered", () => {
  const all = { amount: "", methods: ["CASH", "BKASH", "NAGAD", "ROCKET"] };
  expect(paymentDefaults({ hourlyRate: null, acceptedPaymentMethods: [] })).toEqual(all);
  expect(paymentDefaults(undefined)).toEqual(all);
});

it("a rate of zero is no rate", () => {
  expect(paymentDefaults({ hourlyRate: 0 }).amount).toBe("");
});
