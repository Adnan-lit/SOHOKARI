import client from "./client";
import type { ServiceCategory } from "@/lib/config";
import type { ApiResponse } from "@/types/models";

export type RecommendationResponse = {
  providerId: string;
  name: string;
  profilePhoto?: string;
  serviceCategory: ServiceCategory;
  skills?: string[];
  hourlyRate?: number;
  averageRating?: number;
  reputationScore?: number;
  isAvailable: boolean;
  badges?: string[];
  distanceKm?: number;
  recommendationScore?: number;
  /** The admin approved this provider's documents. Missing from an older backend. */
  verified?: boolean;
};

export type AiChatResponse = {
  sessionId: string;
  reply: string;
  detectedIntent?: string;
  suggestedProviders: RecommendationResponse[];
  totalProviderFound: number;
};

export const aiApi = {
  chat: async (payload: {
    message: string;
    latitude?: number;
    longitude?: number;
    sessionId?: string;
  }) => {
    const { data: res } = await client.post<ApiResponse<AiChatResponse>>(
      "/ai/chat",
      payload,
    );
    return res.data;
  },
  clearHistory: async () => {
    await client.delete("/ai/chat/history");
  },
  getRecommendations: async (params: {
    lat?: number;
    lng?: number;
    category?: ServiceCategory;
    limit?: number;
  }) => {
    const { data: res } = await client.get<
      ApiResponse<RecommendationResponse[]>
    >("/recommendations", { params });
    return res.data;
  },
};
