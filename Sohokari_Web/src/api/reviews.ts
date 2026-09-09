import client from "./client";
import type { ApiResponse, Page } from "@/types/models";

export type ReviewResponse = {
  reviewId: string;
  bookingId: string;
  customerId: string;
  customerName: string;
  customerPhoto?: string;
  providerId: string;
  serviceQuality: number;
  communication: number;
  timeliness: number;
  professionalBehavior: number;
  overallSatisfaction: number;
  averageRating: number;
  reviewText?: string;
  createdAt: string;
};

export type CreateReviewPayload = {
  bookingId: string;
  serviceQuality: number;
  communication: number;
  timeliness: number;
  professionalBehavior: number;
  overallSatisfaction: number;
  reviewText?: string;
};

export const reviewsApi = {
  create: async (payload: CreateReviewPayload) => {
    const { data: res } = await client.post<ApiResponse<ReviewResponse>>(
      "/reviews",
      payload,
    );
    return res.data;
  },
  getByProvider: async (providerId: string, page = 0, size = 10) => {
    const { data: res } = await client.get<ApiResponse<Page<ReviewResponse>>>(
      `/reviews/provider/${providerId}`,
      { params: { page, size } },
    );
    return res.data.content;
  },
  checkExists: async (bookingId: string) => {
    const { data: res } = await client.get<ApiResponse<{ exists: boolean }>>(
      `/reviews/booking/${bookingId}/exists`,
    );
    return res.data.exists;
  },
};
