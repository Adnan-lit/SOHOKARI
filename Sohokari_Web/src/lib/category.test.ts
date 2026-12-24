import { expect, it } from "vitest";
import { categoryLabel } from "./category";

const dictionary: Record<string, string> = { "category.AC_CLEANER": "AC Service", "category.BUA": "গৃহকর্মী" };
const t = (key: string) => dictionary[key] ?? key;

it("categoryLabel uses the dictionary", () => {
  expect(categoryLabel("AC_CLEANER", t)).toBe("AC Service");
  expect(categoryLabel("BUA", t)).toBe("গৃহকর্মী");
});

it("categoryLabel falls back for an unknown code", () => {
  expect(categoryLabel("NEW_THING", t)).toBe("New Thing");
});

it("without a dictionary it uses the shared English names", () => {
  expect(categoryLabel("BUA")).toBe("House Maid");
  expect(categoryLabel("AC_CLEANER")).toBe("AC Service");
});

it("a missing category is an empty label", () => {
  expect(categoryLabel(null, t)).toBe("");
  expect(categoryLabel(undefined)).toBe("");
});
