import client from "./client";
import type { BookingStatus } from "@/lib/config";
import type { ApiResponse, Page } from "@/types/models";

export type BookingResponse = {
  bookingId: string;
  customerId: string;
  customerName: string;
  providerId: string;
  /** The provider's user id, for chat. Missing from a backend older than this field. */
  providerUserId?: string | null;
  providerName: string;
  providerPhoto?: string;
  serviceCategory: string;
  scheduledDate: string;
  scheduledTime: string;
  notes?: string;
  address: string;
  isUrgent?: boolean;
  status: BookingStatus;
  cancellationReason?: string;
  rejectionReason?: string;
  requestedAt?: string;
  respondedAt?: string;
  completedAt?: string;
  createdAt?: string;
};

export type CreateBookingPayload = {
  providerId: string;
  serviceCategory: string;
  scheduledDate: string;
  scheduledTime: string;
  notes?: string;
  address: string;
  isUrgent?: boolean;
};

export const bookingsApi = {
  create: async (payload: CreateBookingPayload) => {
    const { data: res } = await client.post<ApiResponse<BookingResponse>>(
      "/bookings",
      payload,
    );
    return res.data;
  },
  getById: async (id: string) => {
    const { data: res } = await client.get<ApiResponse<BookingResponse>>(
      `/bookings/${id}`,
    );
    return res.data;
  },
  getMy: async (status?: BookingStatus, page = 0, size = 20) => {
    const { data: res } = await client.get<ApiResponse<Page<BookingResponse>>>(
      "/bookings/my",
      { params: { ...(status ? { status } : {}), page, size } },
    );
    return res.data.content;
  },
  accept: async (id: string) => {
    const { data: res } = await client.put<ApiResponse<BookingResponse>>(
      `/bookings/${id}/accept`,
    );
    return res.data;
  },
  reject: async (id: string, reason: string) => {
    const { data: res } = await client.put<ApiResponse<BookingResponse>>(
      `/bookings/${id}/reject`,
      { reason },
    );
    return res.data;
  },
  start: async (id: string) => {
    const { data: res } = await client.put<ApiResponse<BookingResponse>>(
      `/bookings/${id}/start`,
    );
    return res.data;
  },
  complete: async (id: string) => {
    const { data: res } = await client.put<ApiResponse<BookingResponse>>(
      `/bookings/${id}/complete`,
    );
    return res.data;
  },
  cancel: async (id: string, reason = "") => {
    const { data: res } = await client.put<ApiResponse<BookingResponse>>(
      `/bookings/${id}/cancel`,
      { reason: reason || "" },
    );
    return res.data;
  },
};
