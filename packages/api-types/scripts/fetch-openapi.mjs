#!/usr/bin/env node
/**
 * Fetch live OpenAPI from a running Sohokari backend and overwrite openapi.json.
 * Usage: OPENAPI_URL=https://host/v3/api-docs npm run fetch-openapi
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = dirname(fileURLToPath(import.meta.url));
const url =
  process.env.OPENAPI_URL ||
  "https://sohokari-backend.onrender.com/v3/api-docs";

const res = await fetch(url);
if (!res.ok) {
  console.error(`Failed to fetch ${url}: ${res.status}`);
  process.exit(1);
}
const json = await res.json();
const out = join(root, "..", "openapi.json");
writeFileSync(out, JSON.stringify(json, null, 2) + "\n");
console.log(`Wrote ${out}`);
