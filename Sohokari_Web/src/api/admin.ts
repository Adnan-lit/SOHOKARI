import client from "./client";
import type { ApiResponse } from "@/types/models";
import type { ProviderProfileResponse } from "./providers";

export const adminApi = {
  getPendingVerifications: async () => {
    const { data: res } = await client.get<
      ApiResponse<ProviderProfileResponse[]>
    >("/admin/verifications/pending");
    return res.data;
  },
  approveVerification: async (providerId: string) => {
    const { data: res } = await client.post<
      ApiResponse<ProviderProfileResponse>
    >(`/admin/verifications/${providerId}/approve`);
    return res.data;
  },
  /** Rejects a provider's documents. The reason, if any, is shown to the provider. */
  rejectVerification: async (providerId: string, reason?: string) => {
    const text = reason?.trim();
    const { data: res } = await client.post<
      ApiResponse<ProviderProfileResponse>
    >(`/admin/verifications/${providerId}/reject`, text ? { reason: text } : {});
    return res.data;
  },
};
