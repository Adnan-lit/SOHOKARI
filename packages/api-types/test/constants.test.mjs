import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { BOOKING_STATUSES, SERVICE_CATEGORIES } from "../index.js";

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
