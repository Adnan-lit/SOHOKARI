"use client";

import { Client } from "@stomp/stompjs";
import { WS_URL } from "@/lib/config";

export async function createStompClient(onConnect?: () => void): Promise<Client> {
  let token: string | undefined;
  try {
    const res = await fetch("/api/auth/ws-token", { credentials: "include" });
    if (res.ok) {
      const json = await res.json();
      token = json?.data?.accessToken;
    }
  } catch {
    /* WS may still work if backend allows anonymous subscribe */
  }

  const client = new Client({
    brokerURL: WS_URL.includes("/ws") ? WS_URL : `${WS_URL}/ws`,
    connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
    reconnectDelay: 5000,
    onConnect: () => onConnect?.(),
    debug: () => {},
  });
  client.activate();
  return client;
}
