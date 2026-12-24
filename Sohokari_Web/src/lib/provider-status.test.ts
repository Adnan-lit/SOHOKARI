import { expect, it } from "vitest";
import { canBook, isVerified } from "./provider-status";

it("a provider marked verified, or approved, is verified", () => {
  expect(isVerified({ verified: true })).toBe(true);
  expect(isVerified({ verificationStatus: "APPROVED" })).toBe(true);
});

it("missing fields (a backend not yet redeployed) mean not verified", () => {
  expect(isVerified({})).toBe(false);
  expect(isVerified({ verified: false, verificationStatus: "PENDING_REVIEW" })).toBe(false);
});

it("a rejected provider can't be booked", () => {
  expect(canBook({ verificationStatus: "REJECTED", isAvailable: true })).toBe(false);
});

it("an available provider with no status (an older profile) can be booked", () => {
  expect(canBook({ isAvailable: true })).toBe(true);
  expect(canBook({ verificationStatus: "UNVERIFIED", isAvailable: true })).toBe(true);
});

it("an unavailable provider, or one whose availability is unknown, can't be booked (as the backend says)", () => {
  expect(canBook({ isAvailable: false })).toBe(false);
  expect(canBook({ verificationStatus: "APPROVED" })).toBe(false);
});
