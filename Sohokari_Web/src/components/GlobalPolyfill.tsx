"use client";

// Polyfill for libraries that expect Node's `global`
if (typeof globalThis !== "undefined" && !(globalThis as { global?: unknown }).global) {
  (globalThis as { global: typeof globalThis }).global = globalThis;
}

export function GlobalPolyfill() {
  return null;
}
