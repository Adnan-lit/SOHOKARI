import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { API_TIMEOUT } from "@/lib/config";

let _onForceLogout: (() => void) | null = null;
export const setForceLogoutHandler = (fn: () => void) => {
  _onForceLogout = fn;
};

/** No-ops kept for call-site compatibility; tokens live in httpOnly cookies. */
export const saveToken = async (_t: string) => {};
export const clearToken = async () => {};
export const getToken = async () => null;
export const saveRefresh = async (_t: string) => {};
export const getRefresh = async () => null;
export const clearRefresh = async () => {};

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
