import { expect, it } from "vitest";
import { sessionFromProfile, sessionFromToken } from "./user-session";

it("a token alone gives no user id: its subject is the email", () => {
  expect(sessionFromToken({ sub: "a@b.c", role: "CUSTOMER" })).toEqual({
    userId: null,
    role: "CUSTOMER",
    email: "a@b.c",
    name: null,
    profilePhoto: null,
    hasSession: true,
  });
});

it("an unknown role in the token is no role", () => {
  expect(sessionFromToken({ sub: "a@b.c", role: "ROOT" }).role).toBeNull();
});

it("the profile gives the real user id and photo", () => {
  expect(
    sessionFromProfile({ id: "u1", name: "Ayesha", email: "a@b.c", role: "PROVIDER", profilePhoto: "https://x.example/p.jpg" }),
  ).toEqual({
    userId: "u1",
    role: "PROVIDER",
    email: "a@b.c",
    name: "Ayesha",
    profilePhoto: "https://x.example/p.jpg",
    hasSession: true,
  });
});

it("a profile without a photo has a null photo", () => {
  expect(sessionFromProfile({ id: "u1", name: "Ayesha", email: "a@b.c", role: "CUSTOMER" }).profilePhoto).toBeNull();
});
