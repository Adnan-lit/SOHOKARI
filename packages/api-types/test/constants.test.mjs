import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { BOOKING_STATUSES, SERVICE_CATEGORIES, TRADE_LICENSE_REQUIRED, requiresTradeLicense } from "../index.js";

const { schemas } = JSON.parse(
  readFileSync(new URL("../openapi.json", import.meta.url), "utf8"),
).components;

test("SERVICE_CATEGORIES has every category in the API, in the same order", () => {
  assert.deepEqual(
    SERVICE_CATEGORIES.map((c) => c.key),
    schemas.ServiceCategory.enum,
  );
});

test("BOOKING_STATUSES has every status in the API, in the same order", () => {
  assert.deepEqual(BOOKING_STATUSES, schemas.BookingStatus.enum);
});

test("TRADE_LICENSE_REQUIRED is the backend's list", () => {
  const source = readFileSync(
    new URL("../../../Sohokari_Backend/src/main/java/com/adnan/sohokari_backend/service/AuthService.java", import.meta.url),
    "utf8",
  );
  const list = source.match(/TRADE_LICENSE_REQUIRED\s*=\s*Arrays\.asList\(([^)]*)\)/);
  assert.ok(list, "AuthService.TRADE_LICENSE_REQUIRED not found: update this test with the backend");
  const backend = [...list[1].matchAll(/ServiceCategory\.([A-Z_]+)/g)].map((m) => m[1]);
  assert.deepEqual(TRADE_LICENSE_REQUIRED, ["ELECTRICIAN", "PLUMBER", "AC_CLEANER", "REPAIRMAN"]);
  assert.deepEqual(TRADE_LICENSE_REQUIRED, backend);
});

test("every licence category is a service category", () => {
  const keys = SERVICE_CATEGORIES.map((c) => c.key);
  for (const category of TRADE_LICENSE_REQUIRED) assert.ok(keys.includes(category), category);
});

test("requiresTradeLicense", () => {
  assert.equal(requiresTradeLicense("ELECTRICIAN"), true);
  assert.equal(requiresTradeLicense("CLEANER"), false);
  assert.equal(requiresTradeLicense(null), false);
  assert.equal(requiresTradeLicense(undefined), false);
});
