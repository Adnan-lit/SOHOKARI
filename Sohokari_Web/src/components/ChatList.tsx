"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { chatApi } from "@/api/chat";
import { useI18n } from "@/store/i18n";

export default function ChatListPage({
  basePath = "/app/chat",
}: {
  basePath?: string;
}) {
  const { t } = useI18n();
  const conversations = useQuery({
    queryKey: ["conversations"],
    queryFn: () => chatApi.getConversations(),
  });

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">{t("chat.title")}</h1>
      {conversations.isLoading && <p>{t("common.loading")}</p>}
      <div className="space-y-2">
        {(conversations.data ?? []).map((c) => (
          <Link
            key={c.bookingId}
            href={`${basePath}/${c.bookingId}?otherUserId=${c.otherUserId}`}
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-emerald-300"
          >
            <div>
              <p className="font-semibold">{c.otherUserName}</p>
              <p className="truncate text-sm text-slate-500">
                {c.lastMessage ?? "No messages yet"}
              </p>
            </div>
            {c.unreadCount > 0 && (
              <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-xs text-white">
                {c.unreadCount}
              </span>
            )}
          </Link>
        ))}
      </div>
      {!conversations.isLoading && (conversations.data?.length ?? 0) === 0 && (
        <p className="text-slate-500">No conversations yet.</p>
      )}
    </div>
  );
}
