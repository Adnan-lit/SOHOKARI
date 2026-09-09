import axios from "axios";
import type {
  LoginRequest,
  RegisterCustomerRequest,
  RegisterProviderRequest,
  ApiResponse,
  UserRole,
} from "@/types/models";

export type SessionUser = {
  userId: string;
  name: string;
  role: UserRole;
  email: string;
  profilePhoto?: string;
};

const authClient = axios.create({
  baseURL: "/api/auth",
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

export const authApi = {
  login: async (data: LoginRequest) => {
    const { data: res } = await authClient.post<ApiResponse<SessionUser>>(
      "/login",
      data,
    );
    return res;
  },
  registerCustomer: async (data: RegisterCustomerRequest) => {
    const { data: res } = await authClient.post<ApiResponse<SessionUser>>(
      "/register/customer",
      data,
    );
    return res;
  },
  registerProvider: async (data: RegisterProviderRequest) => {
    const { data: res } = await authClient.post<ApiResponse<SessionUser>>(
      "/register/provider",
      data,
    );
    return res;
  },
  me: async () => {
    const { data: res } = await authClient.get<
      ApiResponse<{
        userId: string | null;
        role: UserRole | null;
        email: string | null;
        name: string | null;
        hasSession: boolean;
      }>
    >("/me");
    return res;
  },
  logout: async () => {
    await authClient.post("/logout");
  },
};
