import { beforeEach, expect, it, vi } from "vitest";
import { adminApi } from "./admin";

const post = vi.hoisted(() => vi.fn());
vi.mock("./client", () => ({ default: { post } }));

beforeEach(() => {
  post.mockReset();
  post.mockResolvedValue({ data: { success: true, data: {} } });
});

it("rejectVerification sends the reason", async () => {
  await adminApi.rejectVerification("p1", "Blurry");
  expect(post).toHaveBeenCalledWith("/admin/verifications/p1/reject", { reason: "Blurry" });
});

it("a reject with no reason, or a blank one, sends none", async () => {
  await adminApi.rejectVerification("p1");
  await adminApi.rejectVerification("p1", "   ");
  expect(post).toHaveBeenNthCalledWith(1, "/admin/verifications/p1/reject", {});
  expect(post).toHaveBeenNthCalledWith(2, "/admin/verifications/p1/reject", {});
});
