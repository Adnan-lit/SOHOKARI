import { expect, it } from "vitest";
import { SERVICE_CATEGORIES } from "@sohokari/api-types";
import { translations } from "./i18n";

it("en and bn have the same keys", () => {
  expect(Object.keys(translations.bn).sort()).toEqual(Object.keys(translations.en).sort());
});

it("every service category has a label in both languages", () => {
  for (const { key, label } of SERVICE_CATEGORIES) {
    expect(translations.en[`category.${key}`]).toBe(label);
    expect(translations.bn[`category.${key}`]).toBeTruthy();
  }
});
