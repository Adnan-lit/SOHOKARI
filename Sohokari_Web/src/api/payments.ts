import client from "./client";
import type { ApiResponse } from "@/types/models";

export type PaymentMethod = "CASH" | "BKASH" | "NAGAD" | "ROCKET";
export type PaymentStatus = "PENDING" | "CONFIRMED" | "DISPUTED";

export type PaymentResponse = {
  paymentId: string;
  bookingId: string;
  customerId: string;
  customerName?: string;
  providerId: string;
  providerName?: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  providerPaymentNumber?: string;
  serviceCategory?: string;
  address?: string;
  scheduledDate?: string;
  confirmedAt?: string;
  createdAt?: string;
};

export const paymentsApi = {
  create: async (payload: {
    bookingId: string;
    amount: number;
    paymentMethod: PaymentMethod;
  }) => {
    const { data: res } = await client.post<ApiResponse<PaymentResponse>>(
      "/payments",
      payload,
    );
    return res.data;
  },
  confirm: async (paymentId: string) => {
    const { data: res } = await client.put<ApiResponse<PaymentResponse>>(
      `/payments/${paymentId}/confirm`,
    );
    return res.data;
  },
  getByBooking: async (bookingId: string) => {
    const { data: res } = await client.get<ApiResponse<PaymentResponse>>(
      `/payments/booking/${bookingId}`,
    );
    return res.data;
  },
  getInvoice: async (paymentId: string) => {
    const { data: res } = await client.get<ApiResponse<PaymentResponse>>(
      `/payments/${paymentId}/invoice`,
    );
    return res.data;
  },
  getMy: async () => {
    const { data: res } = await client.get<ApiResponse<PaymentResponse[]>>(
      "/payments/my",
    );
    return res.data;
  },
};
