"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Client } from "@stomp/stompjs";
import { chatApi, type ChatMessageResponse } from "@/api/chat";
import { bookingsApi } from "@/api/bookings";
import { chatPartnerId, mergeIncoming, chatTitle } from "@/lib/chat";
import { createStompClient } from "@/lib/stomp";
import { useAuthStore } from "@/store/authStore";

function ChatRoomInner() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const params = useSearchParams();
  const { userId, role } = useAuthStore();
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [live, setLive] = useState<ChatMessageResponse[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const stompRef = useRef<Client | null>(null);

  const booking = useQuery({
    queryKey: ["booking", bookingId],
    queryFn: () => bookingsApi.getById(bookingId),
    enabled: !!bookingId,
  });

  const messages = useQuery({
    queryKey: ["messages", bookingId],
    queryFn: () => chatApi.getMessages(bookingId),
    enabled: !!bookingId,
  });

  // The fallback when the booking doesn't say who the provider's user is (an older backend).
  const conversations = useQuery({
    queryKey: ["conversations"],
    queryFn: () => chatApi.getConversations(),
  });

  // The backend now works out the receiver itself; it is still sent because an older backend requires it.
  const receiverId =
    chatPartnerId(bookingId, userId, booking.data) ||
    params.get("otherUserId") ||
    conversations.data?.find((c) => c.bookingId === bookingId)?.otherUserId ||
    "";

  useEffect(() => {
    if (!bookingId) return;
    let active = true;
    void (async () => {
      const client = await createStompClient();
      if (!active) {
        void client.deactivate();
        return;
      }
      stompRef.current = client;
      client.onConnect = () => {
        // The backend delivers each message to its receiver's own queue, for all of their chats.
        client.subscribe("/user/queue/messages", (frame) => {
          try {
            const msg = JSON.parse(frame.body) as ChatMessageResponse;
            setLive((prev) => mergeIncoming(prev, msg, bookingId));
            // Seen as it arrives, so it doesn't count as unread.
            if (msg.bookingId === bookingId) void chatApi.markAsRead(bookingId).catch(() => {});
          } catch {
            /* ignore malformed */
          }
        });
      };
    })();
    void chatApi.markAsRead(bookingId).catch(() => {});
    return () => {
      active = false;
      void stompRef.current?.deactivate();
    };
  }, [bookingId]);

  const allMessages = [...(messages.data ?? []), ...live].filter(
    (m, i, arr) => arr.findIndex((x) => x.messageId === m.messageId) === i,
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [allMessages.length]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !receiverId) return;
    const content = text.trim();
    setText("");
    await chatApi.sendMessage({
      bookingId,
      receiverId,
      content,
      messageType: "TEXT",
    });
    void qc.invalidateQueries({ queryKey: ["messages", bookingId] });
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-6rem)] max-w-3xl flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 px-4 py-3 font-semibold">
        Chat ·{" "}
        {chatTitle(
          booking.data,
          role,
          bookingId,
          conversations.data?.find((c) => c.bookingId === bookingId)?.otherUserName,
        )}
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {allMessages.map((m) => {
          const mine = m.senderId === userId;
          return (
            <div
              key={m.messageId}
              className={`flex ${mine ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${
                  mine
                    ? "bg-emerald-500 text-white"
                    : "bg-slate-100 text-slate-800"
                }`}
              >
                {!mine && (
                  <p className="mb-0.5 text-xs opacity-70">{m.senderName}</p>
                )}
                <p>{m.content}</p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-slate-200 p-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message…"
          className="flex-1 rounded-xl border border-slate-300 px-3 py-2"
        />
        <button
          type="submit"
          className="rounded-xl bg-slate-900 px-4 py-2 font-medium text-white"
        >
          Send
        </button>
      </form>
    </div>
  );
}

export default function ChatRoomPage() {
  return (
    <Suspense fallback={<p>Loading chat...</p>}>
      <ChatRoomInner />
    </Suspense>
  );
}
