"use client";

import dynamic from "next/dynamic";

const ChatList = dynamic(() => import("@/components/ChatList"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-[40vh] items-center justify-center text-slate-500">
      Loading chat…
    </div>
  ),
});

export default function ProviderChatListPage() {
  return <ChatList basePath="/provider/chat" />;
}
