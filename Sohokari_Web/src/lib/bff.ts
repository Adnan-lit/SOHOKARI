import { NextRequest, NextResponse } from "next/server";
import {
  clearAuthCookies,
  getRefreshToken,
  setAuthCookies,
} from "@/lib/auth-cookies";
import { serverApiBaseUrl } from "@/lib/env";

type AuthPayload = {
  accessToken: string;
  refreshToken: string;
  userId: string;
  name: string;
  role: string;
  email: string;
  profilePhoto?: string;
};

export async function proxyAuth(
  path: string,
  body: unknown,
): Promise<NextResponse> {
  const upstream = await fetch(`${serverApiBaseUrl()}/api/v1${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const json = await upstream.json().catch(() => null);
  if (!upstream.ok || !json?.data?.accessToken) {
    return NextResponse.json(
      {
        success: false,
        message: json?.message ?? "Authentication failed",
      },
      { status: upstream.status || 400 },
    );
  }

  const data = json.data as AuthPayload;
  const res = NextResponse.json({
    success: true,
    message: json.message ?? "OK",
    data: {
      userId: data.userId,
      name: data.name,
      role: data.role,
      email: data.email,
      profilePhoto: data.profilePhoto,
    },
  });
  setAuthCookies(res, data.accessToken, data.refreshToken);
  return res;
}

export async function refreshAccessToken(): Promise<string | null> {
  const refresh = await getRefreshToken();
  if (!refresh) return null;

  const upstream = await fetch(`${serverApiBaseUrl()}/api/v1/auth/refresh-token`, {
    method: "POST",
    headers: { "Refresh-Token": refresh },
  });
  const json = await upstream.json().catch(() => null);
  const access = json?.data?.accessToken as string | undefined;
  if (!upstream.ok || !access) return null;
  return access;
}

export function unauthorized(): NextResponse {
  const res = NextResponse.json(
    { success: false, message: "Unauthorized" },
    { status: 401 },
  );
  clearAuthCookies(res);
  return res;
}

export async function readJson(req: NextRequest) {
  try {
    return await req.json();
  } catch {
    return {};
  }
}
