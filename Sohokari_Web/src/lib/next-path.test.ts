import { expect, it } from "vitest";
import { safeNext } from "./next-path";

it("a customer goes back to the provider they were looking at", () => {
  expect(safeNext("/app/providers/p1", "CUSTOMER")).toBe("/app/providers/p1");
});

it("the area itself, and a query string on it, are accepted", () => {
  expect(safeNext("/app", "CUSTOMER")).toBe("/app");
  expect(safeNext("/app?category=PLUMBER", "CUSTOMER")).toBe("/app?category=PLUMBER");
  expect(safeNext("/provider/bookings", "PROVIDER")).toBe("/provider/bookings");
  expect(safeNext("/admin", "ADMIN")).toBe("/admin");
});

it.each(["//evil.example", "/\\evil.example", "https://evil.example", "/application", "/provider", "/admin", "app", ""])(
  "%j is refused for a customer",
  (next) => {
    expect(safeNext(next, "CUSTOMER")).toBeNull();
  },
);

it("no next, or no role, gives null", () => {
  expect(safeNext(null, "CUSTOMER")).toBeNull();
  expect(safeNext(undefined, "CUSTOMER")).toBeNull();
  expect(safeNext("/app", null)).toBeNull();
});
