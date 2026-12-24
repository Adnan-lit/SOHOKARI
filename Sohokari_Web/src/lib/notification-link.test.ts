import { expect, it } from "vitest";
import { notificationHref } from "./notification-link";

it("a customer's booking alerts open the booking", () => {
  expect(notificationHref({ type: "BOOKING_ACCEPTED", referenceId: "b1" }, "CUSTOMER")).toBe("/app/bookings/b1");
  expect(notificationHref({ type: "BOOKING_STARTED", referenceId: "b1" }, "CUSTOMER")).toBe("/app/bookings/b1");
});

it("a message alert opens the chat", () => {
  expect(notificationHref({ type: "NEW_MESSAGE", referenceId: "b1" }, "CUSTOMER")).toBe("/app/chat/b1");
});

it("an alert with no reference (an older one) has no link", () => {
  expect(notificationHref({ type: "BOOKING_ACCEPTED" }, "CUSTOMER")).toBeNull();
  expect(notificationHref({ type: "BOOKING_ACCEPTED", referenceId: " " }, "CUSTOMER")).toBeNull();
});

it("an unknown type, or a review (its reference is the review), has no link", () => {
  expect(notificationHref({ type: "SOMETHING_NEW", referenceId: "b1" }, "CUSTOMER")).toBeNull();
  expect(notificationHref({ type: "REVIEW_RECEIVED", referenceId: "r1" }, "PROVIDER")).toBeNull();
});

it("a provider's alerts open the provider area", () => {
  expect(notificationHref({ type: "BOOKING_REQUESTED", referenceId: "b1" }, "PROVIDER")).toBe("/provider/bookings/b1");
  expect(notificationHref({ type: "NEW_MESSAGE", referenceId: "b1" }, "PROVIDER")).toBe("/provider/chat/b1");
  expect(notificationHref({ type: "VERIFICATION_REJECTED", referenceId: "p1" }, "PROVIDER")).toBe("/provider/verification");
});

it("without a customer or provider role there is no link", () => {
  expect(notificationHref({ type: "BOOKING_ACCEPTED", referenceId: "b1" }, null)).toBeNull();
  expect(notificationHref({ type: "BOOKING_ACCEPTED", referenceId: "b1" }, "ADMIN")).toBeNull();
});
