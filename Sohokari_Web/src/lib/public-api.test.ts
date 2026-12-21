import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fetchProvider } from "@/lib/public-api";

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock.mockReset());
  vi.stubEnv("API_BASE_URL", "http://api.test/");
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("asks the configured backend", async () => {
  fetchMock.mockResolvedValue(Response.json({ data: { id: "p1", name: "Rahim" } }));
  await expect(fetchProvider("p1")).resolves.toEqual({ id: "p1", name: "Rahim" });
  expect(fetchMock.mock.calls[0][0]).toBe("http://api.test/api/v1/providers/p1");
});

it("returns null when the backend can't be reached", async () => {
  fetchMock.mockRejectedValue(new TypeError("fetch failed"));
  await expect(fetchProvider("p1")).resolves.toBeNull();
});

it("doesn't hide a missing backend address in production", async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("API_BASE_URL", "");
  await expect(fetchProvider("p1")).rejects.toThrow(/^API_BASE_URL is not set$/);
});
