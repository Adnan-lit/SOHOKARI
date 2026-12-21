/**
 * Backend addresses. They're read when a request needs them, never on import,
 * so `next build` works without them.
 *
 * Next only fills in NEXT_PUBLIC_* values in browser code where the full
 * `process.env.NAME` is written out, so keep those literal.
 */

const LOCAL_BACKEND = "http://localhost:8080";

function clean(value: string | undefined): string {
  return (value ?? "").trim().replace(/\/+$/, "");
}

function localOnly(name: string): string {
  if (process.env.NODE_ENV === "production") throw new Error(`${name} is not set`);
  return LOCAL_BACKEND;
}

/** Backend address for code that runs on the Next.js server. */
export function serverApiBaseUrl(): string {
  return (
    clean(process.env.API_BASE_URL) ||
    clean(process.env.NEXT_PUBLIC_API_BASE_URL) ||
    localOnly("API_BASE_URL")
  );
}

/** Backend address for code that runs in the browser. */
export function publicApiBaseUrl(): string {
  return (
    clean(process.env.NEXT_PUBLIC_API_BASE_URL) || localOnly("NEXT_PUBLIC_API_BASE_URL")
  );
}

/** Live chat address: NEXT_PUBLIC_WS_URL, or the public backend address as ws(s)://…/ws. */
export function publicWsUrl(): string {
  return (
    clean(process.env.NEXT_PUBLIC_WS_URL) ||
    `${publicApiBaseUrl().replace(/^http/, "ws")}/ws`
  );
}
