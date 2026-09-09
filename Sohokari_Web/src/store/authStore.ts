"use client";

import { create } from "zustand";
import { authApi } from "@/api/auth";
import { setForceLogoutHandler } from "@/api/client";
import type {
  LoginRequest,
  RegisterCustomerRequest,
  RegisterProviderRequest,
  UserRole,
} from "@/types/models";

const ROLE_KEY = "sohokari_role";
const NAME_KEY = "sohokari_name";
const EMAIL_KEY = "sohokari_email";
const USERID_KEY = "sohokari_userId";
const PHOTO_KEY = "sohokari_photo";

const store = (k: string, v: string) => localStorage.setItem(k, v);
const load = (k: string) => localStorage.getItem(k);
const remove = (k: string) => localStorage.removeItem(k);

interface AuthState {
  userId: string | null;
  name: string | null;
  email: string | null;
  role: UserRole | null;
  profilePhoto: string | null;
  isLoggedIn: boolean;
  hydrated: boolean;
  loading: boolean;
  hydrate: () => Promise<void>;
  login: (data: LoginRequest) => Promise<UserRole>;
  registerCustomer: (data: RegisterCustomerRequest) => Promise<void>;
  registerProvider: (data: RegisterProviderRequest) => Promise<void>;
  logout: () => Promise<void>;
  setProfilePhoto: (url: string | null) => void;
  setName: (name: string) => void;
}

const applySession = (
  set: (p: Partial<AuthState>) => void,
  data: {
    userId: string;
    name: string;
    role: UserRole;
    email: string;
    profilePhoto?: string;
  },
) => {
  store(ROLE_KEY, data.role);
  store(NAME_KEY, data.name);
  store(EMAIL_KEY, data.email);
  store(USERID_KEY, data.userId);
  if (data.profilePhoto) store(PHOTO_KEY, data.profilePhoto);
  set({
    userId: data.userId,
    name: data.name,
    email: data.email,
    role: data.role,
    profilePhoto: data.profilePhoto ?? null,
    isLoggedIn: true,
  });
};

export const useAuthStore = create<AuthState>((set, get) => {
  if (typeof window !== "undefined") {
    setForceLogoutHandler(() => {
      void get().logout();
    });
  }

  return {
    userId: null,
    name: null,
    email: null,
    role: null,
    profilePhoto: null,
    isLoggedIn: false,
    hydrated: false,
    loading: false,

    hydrate: async () => {
      try {
        const res = await authApi.me();
        if (!res.data?.hasSession || !res.data.role) {
          set({ hydrated: true, isLoggedIn: false });
          return;
        }
        const cachedName = load(NAME_KEY);
        const cachedPhoto = load(PHOTO_KEY);
        set({
          userId: res.data.userId ?? load(USERID_KEY),
          name: res.data.name ?? cachedName,
          email: res.data.email ?? load(EMAIL_KEY),
          role: res.data.role,
          profilePhoto: cachedPhoto,
          isLoggedIn: true,
          hydrated: true,
        });
        if (res.data.role) store(ROLE_KEY, res.data.role);
      } catch {
        set({ hydrated: true, isLoggedIn: false });
      }
    },

    login: async (data) => {
      set({ loading: true });
      try {
        const res = await authApi.login(data);
        applySession(set, res.data);
        return res.data.role;
      } finally {
        set({ loading: false });
      }
    },

    registerCustomer: async (data) => {
      set({ loading: true });
      try {
        const res = await authApi.registerCustomer(data);
        applySession(set, res.data);
      } finally {
        set({ loading: false });
      }
    },

    registerProvider: async (data) => {
      set({ loading: true });
      try {
        const res = await authApi.registerProvider(data);
        applySession(set, res.data);
      } finally {
        set({ loading: false });
      }
    },

    logout: async () => {
      try {
        await authApi.logout();
      } catch {
        /* ignore */
      }
      [ROLE_KEY, NAME_KEY, EMAIL_KEY, USERID_KEY, PHOTO_KEY].forEach(remove);
      set({
        userId: null,
        name: null,
        email: null,
        role: null,
        profilePhoto: null,
        isLoggedIn: false,
      });
    },

    setProfilePhoto: (url) => {
      if (url) store(PHOTO_KEY, url);
      else remove(PHOTO_KEY);
      set({ profilePhoto: url });
    },

    setName: (name) => {
      store(NAME_KEY, name);
      set({ name });
    },
  };
});

export function roleHome(role: UserRole | null): string {
  if (role === "ADMIN") return "/admin";
  if (role === "PROVIDER") return "/provider";
  if (role === "CUSTOMER") return "/app";
  return "/login";
}
