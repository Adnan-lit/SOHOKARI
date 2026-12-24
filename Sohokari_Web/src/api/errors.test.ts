import axios, { AxiosError, type AxiosAdapter } from "axios";
import { expect, it, vi } from "vitest";
import { attachErrorMessages, errorMessage } from "./errors";

/** An axios instance whose every request fails: with an HTTP status and body, or (null) with no response. */
function failing(status: number | null, data?: unknown) {
  const adapter: AxiosAdapter = async (config) => {
    if (status === null) throw new AxiosError("Network Error", AxiosError.ERR_NETWORK, config);
    throw new AxiosError(`Request failed with status code ${status}`, AxiosError.ERR_BAD_REQUEST, config, null, {
      status,
      statusText: "",
      headers: {},
      config,
      data,
    });
  };
  return axios.create({ adapter });
}

it("shows the backend's reason", async () => {
  const client = failing(400, { success: false, message: "Invalid email or password" });
  attachErrorMessages(client);
  await expect(client.post("/login", {})).rejects.toThrow(/^Invalid email or password$/);
});

it("without a body it falls back to the error's own message", async () => {
  const client = failing(500);
  attachErrorMessages(client);
  await expect(client.get("/x")).rejects.toThrow(/^Request failed with status code 500$/);
});

it("a 401 calls the sign-out handler", async () => {
  const onUnauthorized = vi.fn();
  const client = failing(401, { message: "Unauthorized" });
  attachErrorMessages(client, onUnauthorized);
  await expect(client.get("/x")).rejects.toThrow(/^Unauthorized$/);
  expect(onUnauthorized).toHaveBeenCalledOnce();
});

it("other failures don't sign anyone out", async () => {
  const onUnauthorized = vi.fn();
  const client = failing(null);
  attachErrorMessages(client, onUnauthorized);
  await expect(client.get("/x")).rejects.toThrow(/^Network Error$/);
  expect(onUnauthorized).not.toHaveBeenCalled();
});

it("something that isn't an error gets the fallback", () => {
  expect(errorMessage("boom")).toBe("Something went wrong");
  expect(errorMessage(undefined, "Login failed")).toBe("Login failed");
});
