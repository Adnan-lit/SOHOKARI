import { isAxiosError, type AxiosInstance } from "axios";

const DEFAULT_MESSAGE = "Something went wrong";

/** The reason to show a person: the backend's message when it sent one, else the error's own. */
export function errorMessage(error: unknown, fallback: string = DEFAULT_MESSAGE): string {
  if (isAxiosError<{ message?: unknown }>(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message.trim()) return message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

/**
 * Makes failed requests reject with an Error that carries the backend's reason
 * ("Invalid email or password", not "Request failed with status code 400").
 * A 401 also calls onUnauthorized.
 */
export function attachErrorMessages(instance: AxiosInstance, onUnauthorized?: () => void): void {
  instance.interceptors.response.use(
    (response) => response,
    (error: unknown) => {
      if (isAxiosError(error) && error.response?.status === 401) onUnauthorized?.();
      return Promise.reject(new Error(errorMessage(error)));
    },
  );
}
