import { expect, it } from "vitest";
import { chatPartnerId, chatTitle, mergeIncoming } from "./chat";

const booking = { customerId: "c1", providerUserId: "pu1" };

it("the customer writes to the provider's user", () => {
  expect(chatPartnerId("b1", "c1", booking)).toBe("pu1");
});

it("the provider writes to the customer", () => {
  expect(chatPartnerId("b1", "pu1", booking)).toBe("c1");
});

it("an inquiry's partner comes from its id", () => {
  expect(chatPartnerId("inq_c1_pu1", "c1")).toBe("pu1");
  expect(chatPartnerId("inq_c1_pu1", "pu1")).toBe("c1");
  expect(chatPartnerId("inq_c1_pu1", "x9")).toBeNull();
});

it("without providerUserId (a backend not yet redeployed) the customer gets null, so the caller falls back", () => {
  expect(chatPartnerId("b1", "c1", { customerId: "c1" })).toBeNull();
  expect(chatPartnerId("b1", "c1", { customerId: "c1", providerUserId: null })).toBeNull();
});

it("before the user or the booking is known there is no partner", () => {
  expect(chatPartnerId("b1", null, booking)).toBeNull();
  expect(chatPartnerId("b1", "c1", null)).toBeNull();
});

const msg = (messageId: string, bookingId = "b1") => ({ messageId, bookingId, content: messageId });

it("mergeIncoming appends this chat's message", () => {
  expect(mergeIncoming([msg("m1")], msg("m2"), "b1").map((m) => m.messageId)).toEqual(["m1", "m2"]);
});

it("mergeIncoming ignores another chat's message", () => {
  const list = [msg("m1")];
  expect(mergeIncoming(list, msg("m9", "b2"), "b1")).toBe(list);
});

it("mergeIncoming ignores a message it already has", () => {
  const list = [msg("m1")];
  expect(mergeIncoming(list, msg("m1"), "b1")).toBe(list);
});

const names = { providerName: "Karim Electric", customerName: "Rahim" };

it("a customer's chat is titled with the provider's name", () => {
  expect(chatTitle(names, "CUSTOMER", "b1")).toBe("Karim Electric");
});

it("a provider's chat is titled with the customer's name, not their own", () => {
  expect(chatTitle(names, "PROVIDER", "b1")).toBe("Rahim");
});

it("falls back to the conversation's name, then the id, while the booking is missing", () => {
  expect(chatTitle(undefined, "PROVIDER", "b1", "Rahim")).toBe("Rahim");
  expect(chatTitle(undefined, "CUSTOMER", "b1")).toBe("b1");
});
