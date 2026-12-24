import { expect, it } from "vitest";
import { verificationState } from "./verification";

const nidOnly = { nid: true, licence: false };
const both = { nid: true, licence: true };

it("documents under review can't be sent again", () => {
  expect(verificationState("PENDING_REVIEW", "CLEANER", both)).toMatchObject({ locked: true, canSubmit: false });
});

it("a verified provider has nothing to send", () => {
  expect(verificationState("APPROVED", "CLEANER", both)).toMatchObject({ locked: true, canSubmit: false });
});

it("a cleaner can send the NID alone", () => {
  expect(verificationState("UNVERIFIED", "CLEANER", nidOnly)).toEqual({ locked: false, needsLicence: false, canSubmit: true });
});

it("an electrician needs the licence too", () => {
  expect(verificationState("UNVERIFIED", "ELECTRICIAN", nidOnly)).toEqual({ locked: false, needsLicence: true, canSubmit: false });
  expect(verificationState("UNVERIFIED", "ELECTRICIAN", both).canSubmit).toBe(true);
});

it("a rejected provider can send again", () => {
  expect(verificationState("REJECTED", "CLEANER", nidOnly)).toMatchObject({ locked: false, canSubmit: true });
});

it("without the NID there is nothing to send", () => {
  expect(verificationState(undefined, "CLEANER", { nid: false, licence: true }).canSubmit).toBe(false);
});
