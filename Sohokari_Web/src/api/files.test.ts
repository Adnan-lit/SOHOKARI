import { beforeEach, expect, it, vi } from "vitest";
import { filesApi, MAX_UPLOAD_BYTES, UPLOAD_RULES } from "./files";

const post = vi.hoisted(() => vi.fn());
vi.mock("./client", () => ({ default: { post } }));

const photo = (size: number, type: string) => new File([new Uint8Array(size)], "a.jpg", { type });

beforeEach(() => {
  post.mockReset();
});

it("refuses a file over 4 MB without sending it", async () => {
  await expect(filesApi.uploadFile(photo(MAX_UPLOAD_BYTES + 1, "image/jpeg"))).rejects.toThrow(UPLOAD_RULES);
  expect(post).not.toHaveBeenCalled();
});

it("refuses a GIF without sending it", async () => {
  await expect(filesApi.uploadFile(photo(10, "image/gif"))).rejects.toThrow(UPLOAD_RULES);
  expect(post).not.toHaveBeenCalled();
});

it("sends a photo of exactly 4 MB and returns its link", async () => {
  post.mockResolvedValue({ data: { success: true, data: { url: "https://res.cloudinary.com/x.jpg" } } });
  await expect(filesApi.uploadFile(photo(MAX_UPLOAD_BYTES, "image/jpeg"))).resolves.toBe(
    "https://res.cloudinary.com/x.jpg",
  );
  expect(post.mock.calls[0][0]).toBe("/files/upload");
});

it("sends a file the browser has no type for, so the server judges it", async () => {
  post.mockResolvedValue({ data: { success: true, data: { url: "https://res.cloudinary.com/y.jpg" } } });
  await filesApi.uploadFile(photo(10, ""));
  expect(post).toHaveBeenCalled();
});
