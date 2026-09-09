import { NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth-cookies";
import { refreshAccessToken, unauthorized } from "@/lib/bff";
import { getRefreshToken, setAuthCookies } from "@/lib/auth-cookies";

/**
 * Issues the current access token to the browser for STOMP WebSocket auth only.
 * REST traffic stays cookie-based via /api/proxy.
 */
export async function GET() {
  let access = await getAccessToken();
  if (!access) {
    access = (await refreshAccessToken()) ?? undefined;
  }
  if (!access) return unauthorized();

  const res = NextResponse.json({ success: true, data: { accessToken: access } });
  const refresh = await getRefreshToken();
  if (refresh) setAuthCookies(res, access, refresh);
  return res;
}
