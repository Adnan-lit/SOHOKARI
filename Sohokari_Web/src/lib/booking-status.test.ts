import { expect, it } from "vitest";
import { isCompletedLike } from "./booking-status";

it("a completed or reviewed job is done", () => {
  expect(isCompletedLike("COMPLETED")).toBe(true);
  expect(isCompletedLike("REVIEWED")).toBe(true);
});

it("a job in progress, or with no status, is not", () => {
  expect(isCompletedLike("IN_PROGRESS")).toBe(false);
  expect(isCompletedLike(null)).toBe(false);
  expect(isCompletedLike(undefined)).toBe(false);
});
