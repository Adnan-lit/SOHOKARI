import { expect, it } from "vitest";
import { MAX_PORTFOLIO, addPortfolioImage, removePortfolioImage } from "./portfolio";

it("adds a picture at the end", () => {
  expect(addPortfolioImage(["a"], "b")).toEqual(["a", "b"]);
});

it("ignores a picture that is already there", () => {
  expect(addPortfolioImage(["a", "b"], "a")).toEqual(["a", "b"]);
});

it("refuses a seventh picture", () => {
  const six = ["1", "2", "3", "4", "5", "6"];
  expect(MAX_PORTFOLIO).toBe(6);
  expect(addPortfolioImage(six, "7")).toEqual(six);
});

it("removes a picture by its link", () => {
  expect(removePortfolioImage(["a", "b", "c"], "b")).toEqual(["a", "c"]);
  expect(removePortfolioImage(["a"], "x")).toEqual(["a"]);
});
