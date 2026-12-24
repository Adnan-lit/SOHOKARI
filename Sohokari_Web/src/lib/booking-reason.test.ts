import { expect, it } from "vitest";
import { bookingReason } from "./booking-reason";

it("a rejected booking shows the provider's reason", () => {
  expect(bookingReason({ status: "REJECTED", rejectionReason: " Fully booked that day " })).toEqual({
    kind: "rejected",
    text: "Fully booked that day",
  });
});

it("a cancelled booking shows its reason", () => {
  expect(bookingReason({ status: "CANCELLED", cancellationReason: "Plans changed" })).toEqual({
    kind: "cancelled",
    text: "Plans changed",
  });
});

it("a blank reason is no reason", () => {
  expect(bookingReason({ status: "CANCELLED", cancellationReason: "  " })).toBeNull();
  expect(bookingReason({ status: "REJECTED", rejectionReason: null })).toBeNull();
});

it("other statuses show no reason", () => {
  expect(bookingReason({ status: "ACCEPTED", rejectionReason: "old", cancellationReason: "old" })).toBeNull();
});
