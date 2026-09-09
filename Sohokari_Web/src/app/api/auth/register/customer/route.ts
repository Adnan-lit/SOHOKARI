import { NextRequest } from "next/server";
import { proxyAuth, readJson } from "@/lib/bff";

export async function POST(req: NextRequest) {
  const body = await readJson(req);
  return proxyAuth("/auth/register/customer", body);
}
