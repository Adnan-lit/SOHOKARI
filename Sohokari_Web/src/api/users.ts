import client from "./client";
import type { ApiResponse } from "@/types/models";

export type UserProfileResponse = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  profilePhoto?: string;
};

export const usersApi = {
  /** The signed-in account, phone number included. */
  me: async () => {
    const { data: res } = await client.get<ApiResponse<UserProfileResponse>>("/users/me");
    return res.data;
  },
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
