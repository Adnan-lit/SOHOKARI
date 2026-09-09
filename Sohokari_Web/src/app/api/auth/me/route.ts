import { NextResponse } from "next/server";
import { jwtDecode } from "jwt-decode";
import {
  getAccessToken,
  ACCESS_COOKIE,
  setAuthCookies,
  getRefreshToken,
} from "@/lib/auth-cookies";
import { refreshAccessToken, unauthorized } from "@/lib/bff";

type JwtPayload = {
  sub?: string;
  role?: string;
  exp?: number;
};

export async function GET() {
  let access = await getAccessToken();
  if (!access) {
    const refreshed = await refreshAccessToken();
    if (!refreshed) return unauthorized();
    access = refreshed;
    const refresh = await getRefreshToken();
    const res = NextResponse.json({ success: true, data: decodeSession(access) });
    if (refresh) setAuthCookies(res, access, refresh);
    return res;
  }

  try {
    const payload = jwtDecode<JwtPayload>(access);
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      const refreshed = await refreshAccessToken();
      if (!refreshed) return unauthorized();
      const refresh = await getRefreshToken();
      const res = NextResponse.json({
        success: true,
        data: decodeSession(refreshed),
      });
      if (refresh) setAuthCookies(res, refreshed, refresh);
      return res;
    }
    return NextResponse.json({ success: true, data: decodeSession(access) });
  } catch {
    return unauthorized();
  }
}

function decodeSession(token: string) {
  const payload = jwtDecode<JwtPayload & { name?: string; email?: string }>(
    token,
  );
  return {
    userId: payload.sub ?? null,
    role: payload.role ?? null,
    email: payload.email ?? payload.sub ?? null,
    name: payload.name ?? null,
    // Cookie presence is the auth signal; name may be filled by client store
    hasSession: true,
    cookie: ACCESS_COOKIE,
  };
}
