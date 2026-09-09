"use client";

import dynamic from "next/dynamic";

const ChatRoomPage = dynamic(() => import("@/components/ChatRoom"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-[40vh] items-center justify-center text-slate-500">
      Loading conversation…
    </div>
  ),
});

export default function ProviderChatRoomPage() {
  return <ChatRoomPage />;
}
