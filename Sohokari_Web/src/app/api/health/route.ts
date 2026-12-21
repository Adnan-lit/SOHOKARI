import { NextResponse } from "next/server";
import { serverApiBaseUrl } from "@/lib/env";

export async function GET() {
  try {
    const upstream = await fetch(`${serverApiBaseUrl()}/api/v1/health`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    const body = await upstream.json().catch(() => ({
      status: upstream.ok ? "UP" : "DOWN",
    }));
    return NextResponse.json(
      {
        web: "ok",
        backend: body,
        backendStatus: upstream.status,
      },
      { status: upstream.ok ? 200 : 502 },
    );
  } catch (error) {
    return NextResponse.json(
      {
        web: "ok",
        backend: "unreachable",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 502 },
    );
  }
}
