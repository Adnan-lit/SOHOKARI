import { afterEach, beforeEach, expect, it, vi } from "vitest";

const loadConfig = () => import("../next.config");

beforeEach(() => {
  vi.resetModules();
  for (const name of ["VERCEL", "API_BASE_URL", "NEXT_PUBLIC_API_BASE_URL"]) vi.stubEnv(name, "");
});
afterEach(() => vi.unstubAllEnvs());

it("stops a Vercel build that has no backend address", async () => {
  vi.stubEnv("VERCEL", "1");
  await expect(loadConfig()).rejects.toThrow(/^API_BASE_URL is not set\./);
});

it("builds on Vercel once the backend address is set", async () => {
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.test");
  await expect(loadConfig()).resolves.toBeDefined();
});

it("builds anywhere else without one, as in CI", async () => {
  await expect(loadConfig()).resolves.toBeDefined();
});
