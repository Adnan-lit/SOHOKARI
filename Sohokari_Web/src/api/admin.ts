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
  rejectVerification: async (providerId: string) => {
    const { data: res } = await client.post<
      ApiResponse<ProviderProfileResponse>
    >(`/admin/verifications/${providerId}/reject`);
    return res.data;
  },
};
