import { NextRequest, NextResponse } from "next/server";
import {
  getAccessToken,
  getRefreshToken,
  setAuthCookies,
  clearAuthCookies,
} from "@/lib/auth-cookies";
import { refreshAccessToken } from "@/lib/bff";
import { serverApiBaseUrl } from "@/lib/env";

async function forward(
  req: NextRequest,
  pathParts: string[],
  accessToken: string,
): Promise<Response> {
  const search = req.nextUrl.search;
  const url = `${serverApiBaseUrl()}/api/v1/${pathParts.join("/")}${search}`;
  const headers = new Headers();
  const contentType = req.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);
  headers.set("Authorization", `Bearer ${accessToken}`);

  const init: RequestInit = {
    method: req.method,
    headers,
    duplex: "half",
  } as RequestInit;

  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = await req.arrayBuffer();
  }

  return fetch(url, init);
}

async function handle(req: NextRequest, pathParts: string[]) {
  let access = await getAccessToken();
  if (!access) {
    access = (await refreshAccessToken()) ?? undefined;
    if (!access) {
      const res = NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
      clearAuthCookies(res);
      return res;
    }
  }

  let upstream = await forward(req, pathParts, access);
  if (upstream.status === 401) {
    const refreshed = await refreshAccessToken();
    if (!refreshed) {
      const res = NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
      clearAuthCookies(res);
      return res;
    }
    access = refreshed;
    upstream = await forward(req, pathParts, access);
  }

  const body = await upstream.arrayBuffer();
  const res = new NextResponse(body, {
    status: upstream.status,
    headers: {
      "content-type":
        upstream.headers.get("content-type") ?? "application/json",
    },
  });

  // Persist refreshed access if we have both cookies
  const refresh = await getRefreshToken();
  if (refresh && access) setAuthCookies(res, access, refresh);
  return res;
}

type Ctx = { params: Promise<{ path: string[] }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params;
  return handle(req, path);
}
export async function POST(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params;
  return handle(req, path);
}
export async function PUT(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params;
  return handle(req, path);
}
export async function PATCH(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params;
  return handle(req, path);
}
export async function DELETE(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params;
  return handle(req, path);
}
