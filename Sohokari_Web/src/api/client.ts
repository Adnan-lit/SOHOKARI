import axios, { AxiosError } from "axios";
import { API_TIMEOUT } from "@/lib/config";

let _onForceLogout: (() => void) | null = null;
export const setForceLogoutHandler = (fn: () => void) => {
  _onForceLogout = fn;
};

const client = axios.create({
  baseURL: "/api/proxy",
  timeout: API_TIMEOUT,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

client.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ message?: string }>) => {
    if (error.response?.status === 401) {
      _onForceLogout?.();
    }
    const message =
      error.response?.data?.message ?? error.message ?? "Something went wrong";
    return Promise.reject(new Error(message));
  },
);

export default client;
