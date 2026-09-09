import client from "./client";
import type { ApiResponse } from "@/types/models";

export type UserProfileResponse = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  profilePhoto?: string;
};

export const usersApi = {
  updateLocation: async (latitude: number, longitude: number) => {
    const { data: res } = await client.put<
      ApiResponse<{ latitude: number; longitude: number }>
    >("/users/me/location", { latitude, longitude });
    return res.data;
  },
  getLocation: async () => {
    const { data: res } = await client.get<
      ApiResponse<{ latitude: number; longitude: number }>
    >("/users/me/location");
    return res.data;
  },
  updateProfile: async (data: {
    name?: string;
    phone?: string;
    profilePhoto?: string;
  }) => {
    const { data: res } = await client.put<ApiResponse<UserProfileResponse>>(
      "/users/me/profile",
      data,
    );
    return res.data;
  },
};
