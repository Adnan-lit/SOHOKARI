import { expect, it } from "vitest";
import { invoiceHref, noPaymentMessageKey } from "./invoice";

it("each role's invoice is in its own area", () => {
  expect(invoiceHref("PROVIDER", "b1")).toBe("/provider/bookings/b1/invoice");
  expect(invoiceHref("CUSTOMER", "b1")).toBe("/app/bookings/b1/invoice");
});

it("with no payment, the provider is told it isn't paid yet and the customer that there is none", () => {
  expect(noPaymentMessageKey("PROVIDER")).toBe("invoice.notPaidYet");
  expect(noPaymentMessageKey("CUSTOMER")).toBe("invoice.noPayment");
});
