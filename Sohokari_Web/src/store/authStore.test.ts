import { beforeEach, expect, it, vi } from "vitest";
import { useAuthStore } from "./authStore";

const { clear, login, logout, me } = vi.hoisted(() => ({
  clear: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  me: vi.fn(),
}));
vi.mock("@/lib/queryClient", () => ({ queryClient: { clear } }));
vi.mock("@/api/auth", () => ({ authApi: { login, logout, me } }));

const storage = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => void storage.set(key, String(value)),
  removeItem: (key: string) => void storage.delete(key),
});

const customer = { userId: "u2", name: "Bina", role: "CUSTOMER", email: "bina@example.com" };

beforeEach(() => {
  storage.clear();
  vi.clearAllMocks();
  useAuthStore.setState({ userId: null, name: null, email: null, role: null, profilePhoto: null, isLoggedIn: false });
});

it("logging out clears cached data", async () => {
  logout.mockResolvedValue(undefined);
  await useAuthStore.getState().logout();
  expect(clear).toHaveBeenCalled();
});

it("signing in clears cached data", async () => {
  login.mockResolvedValue({ data: customer });
  await useAuthStore.getState().login({ email: customer.email, password: "pw" });
  expect(clear).toHaveBeenCalled();
});

it("signing in without a photo drops the previous photo", async () => {
  storage.set("sohokari_photo", "https://x.example/old.jpg");
  useAuthStore.setState({ profilePhoto: "https://x.example/old.jpg" });
  login.mockResolvedValue({ data: customer });
  await useAuthStore.getState().login({ email: customer.email, password: "pw" });
  expect(storage.has("sohokari_photo")).toBe(false);
  expect(useAuthStore.getState().profilePhoto).toBeNull();
});

it("after a reload the user id and photo come from the server", async () => {
  storage.set("sohokari_userId", "a@example.com");
  storage.set("sohokari_photo", "https://x.example/old.jpg");
  me.mockResolvedValue({
    data: { userId: "u1", role: "CUSTOMER", email: "a@example.com", name: "Ayesha", profilePhoto: "https://x.example/new.jpg", hasSession: true },
  });
  await useAuthStore.getState().hydrate();
  expect(useAuthStore.getState().userId).toBe("u1");
  expect(useAuthStore.getState().profilePhoto).toBe("https://x.example/new.jpg");
});

it("when only the token is known, the saved user id and photo are kept", async () => {
  storage.set("sohokari_userId", "u1");
  storage.set("sohokari_photo", "https://x.example/p.jpg");
  me.mockResolvedValue({
    data: { userId: null, role: "CUSTOMER", email: "a@example.com", name: null, profilePhoto: null, hasSession: true },
  });
  await useAuthStore.getState().hydrate();
  expect(useAuthStore.getState().userId).toBe("u1");
  expect(useAuthStore.getState().profilePhoto).toBe("https://x.example/p.jpg");
});
