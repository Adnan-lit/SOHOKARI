import { NextResponse } from "next/server";
import { jwtDecode } from "jwt-decode";
import { getAccessToken, getRefreshToken, setAuthCookies } from "@/lib/auth-cookies";
import { refreshAccessToken, unauthorized } from "@/lib/bff";
import { serverApiBaseUrl } from "@/lib/env";
import { sessionFromProfile, sessionFromToken, type UserSession } from "@/lib/user-session";

type JwtPayload = {
  sub?: string;
  role?: string;
  email?: string;
  name?: string;
  exp?: number;
};

/** How long to wait for the backend's profile before answering from the token alone. */
const PROFILE_TIMEOUT_MS = 5000;

export async function GET() {
  let access = await getAccessToken();
  let refreshed = false;
  if (!access || isExpired(access)) {
    const fresh = await refreshAccessToken();
    if (!fresh) return unauthorized();
    access = fresh;
    refreshed = true;
  }

  let payload: JwtPayload;
  try {
    payload = jwtDecode<JwtPayload>(access);
  } catch {
    return unauthorized();
  }

  const session = await loadSession(access, payload);
  if (!session) return unauthorized();

  const res = NextResponse.json({ success: true, data: session });
  if (refreshed) {
    const refresh = await getRefreshToken();
    if (refresh) setAuthCookies(res, access, refresh);
  }
  return res;
}

function isExpired(token: string): boolean {
  try {
    const { exp } = jwtDecode<JwtPayload>(token);
    return exp != null && exp * 1000 < Date.now();
  } catch {
    return false; // unreadable: refused when decoded above
  }
}

/**
 * The signed-in person from the backend's profile, which has the real user id
 * (the token's subject is the email). Null when the backend refuses the token.
 * If the backend is slow or down (the free plan sleeps), the token is enough to stay signed in.
 */
async function loadSession(access: string, payload: JwtPayload): Promise<UserSession | null> {
  try {
    const upstream = await fetch(`${serverApiBaseUrl()}/api/v1/users/me`, {
      headers: { Authorization: `Bearer ${access}` },
      cache: "no-store",
      signal: AbortSignal.timeout(PROFILE_TIMEOUT_MS),
    });
    if (upstream.status === 401 || upstream.status === 403) return null;
    if (upstream.ok) {
      const json = await upstream.json().catch(() => null);
      if (json?.data?.id) return sessionFromProfile(json.data);
    }
  } catch {
    // timed out or unreachable
  }
  return sessionFromToken(payload);
}
