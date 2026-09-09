import client from "./client";
import type { ApiResponse, Page } from "@/types/models";

export type ChatMessageResponse = {
  messageId: string;
  bookingId: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  content: string;
  messageType: "TEXT" | "IMAGE" | "LOCATION";
  sentAt: string;
  read: boolean;
};

export type ConversationResponse = {
  bookingId: string;
  otherUserId: string;
  otherUserName: string;
  otherUserPhoto?: string;
  lastMessage?: string;
  lastMessageAt?: string;
  unreadCount: number;
};

export type NotificationResponse = {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: string;
  referenceId?: string;
  read: boolean;
  createdAt: string;
};

export const chatApi = {
  sendMessage: async (payload: {
    bookingId: string;
    receiverId: string;
    content: string;
    messageType: "TEXT" | "IMAGE" | "LOCATION";
  }) => {
    const { data: res } = await client.post<ApiResponse<ChatMessageResponse>>(
      "/chats/send",
      payload,
    );
    return res.data;
  },
  getMessages: async (bookingId: string, page = 0, size = 50) => {
    const { data: res } = await client.get<
      ApiResponse<Page<ChatMessageResponse>>
    >(`/chats/${bookingId}/messages`, { params: { page, size } });
    return res.data.content;
  },
  getConversations: async () => {
    const { data: res } = await client.get<ApiResponse<ConversationResponse[]>>(
      "/chats/conversations",
    );
    return res.data;
  },
  markAsRead: async (bookingId: string) => {
    await client.put(`/chats/${bookingId}/read`);
  },
};

export const notificationsApi = {
  getAll: async (page = 0, size = 20) => {
    const { data: res } = await client.get<
      ApiResponse<Page<NotificationResponse>>
    >("/notifications", { params: { page, size } });
    return res.data.content;
  },
  getUnreadCount: async () => {
    const { data: res } = await client.get<ApiResponse<Record<string, number>>>(
      "/notifications/unread-count",
    );
    return res.data["count"] ?? Object.values(res.data)[0] ?? 0;
  },
  markRead: async (id: string) => {
    await client.put(`/notifications/${id}/read`);
  },
  markAllRead: async () => {
    await client.put("/notifications/read-all");
  },
};
