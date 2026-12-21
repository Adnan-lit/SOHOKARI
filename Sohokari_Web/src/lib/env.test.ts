import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { publicApiBaseUrl, publicWsUrl, serverApiBaseUrl } from "@/lib/env";

function env(values: Record<string, string>) {
  for (const [name, value] of Object.entries(values)) vi.stubEnv(name, value);
}

beforeEach(() =>
  env({ API_BASE_URL: "", NEXT_PUBLIC_API_BASE_URL: "", NEXT_PUBLIC_WS_URL: "" }),
);
afterEach(() => vi.unstubAllEnvs());

describe("serverApiBaseUrl", () => {
  it("strips a trailing slash", () => {
    env({ API_BASE_URL: "http://api.test/" });
    expect(serverApiBaseUrl()).toBe("http://api.test");
  });

  it("ignores spaces around the value", () => {
    env({ API_BASE_URL: " http://api.test/ " });
    expect(serverApiBaseUrl()).toBe("http://api.test");
  });

  it("prefers API_BASE_URL on the server", () => {
    env({ API_BASE_URL: "http://internal.test", NEXT_PUBLIC_API_BASE_URL: "http://public.test" });
    expect(serverApiBaseUrl()).toBe("http://internal.test");
  });

  it("uses the public address when API_BASE_URL is empty", () => {
    env({ NEXT_PUBLIC_API_BASE_URL: "http://public.test/" });
    expect(serverApiBaseUrl()).toBe("http://public.test");
  });

  it("uses localhost outside production", () => {
    env({ NODE_ENV: "development" });
    expect(serverApiBaseUrl()).toBe("http://localhost:8080");
  });

  it("throws in production when unset", () => {
    env({ NODE_ENV: "production" });
    expect(() => serverApiBaseUrl()).toThrow(/^API_BASE_URL is not set$/);
  });
});

describe("publicApiBaseUrl", () => {
  it("strips a trailing slash", () => {
    env({ NEXT_PUBLIC_API_BASE_URL: "https://api.test/" });
    expect(publicApiBaseUrl()).toBe("https://api.test");
  });

  it("uses localhost outside production", () => {
    env({ NODE_ENV: "development" });
    expect(publicApiBaseUrl()).toBe("http://localhost:8080");
  });

  it("throws in production when unset", () => {
    env({ NODE_ENV: "production" });
    expect(() => publicApiBaseUrl()).toThrow(/^NEXT_PUBLIC_API_BASE_URL is not set$/);
  });
});

describe("publicWsUrl", () => {
  it("uses NEXT_PUBLIC_WS_URL when set", () => {
    env({ NEXT_PUBLIC_WS_URL: "wss://chat.test/ws/", NEXT_PUBLIC_API_BASE_URL: "https://api.test" });
    expect(publicWsUrl()).toBe("wss://chat.test/ws");
  });

  it("derives the websocket url", () => {
    env({ NEXT_PUBLIC_API_BASE_URL: "https://api.test" });
    expect(publicWsUrl()).toBe("wss://api.test/ws");
  });

  it("uses localhost outside production", () => {
    env({ NODE_ENV: "development" });
    expect(publicWsUrl()).toBe("ws://localhost:8080/ws");
  });

  it("throws in production when neither address is set", () => {
    env({ NODE_ENV: "production" });
    expect(() => publicWsUrl()).toThrow(/^NEXT_PUBLIC_API_BASE_URL is not set$/);
  });
});

it("import never throws", async () => {
  env({ NODE_ENV: "production" });
  vi.resetModules();
  await expect(import("@/lib/env")).resolves.toBeDefined();
});
