import { expect, it } from "vitest";
import { profileForm } from "./profile-form";

it("fills the phone (and name) from the account", () => {
  expect(profileForm({ name: "Rahim", phone: "01712345678" }, "Old name")).toEqual({
    name: "Rahim",
    phone: "01712345678",
  });
});

it("uses the saved name while the account is still loading", () => {
  expect(profileForm(undefined, "Rahim")).toEqual({ name: "Rahim", phone: "" });
  expect(profileForm(null, null)).toEqual({ name: "", phone: "" });
});

it("an account with no phone gives an empty box", () => {
  expect(profileForm({ name: "Rahim", phone: null }, "Rahim").phone).toBe("");
});
