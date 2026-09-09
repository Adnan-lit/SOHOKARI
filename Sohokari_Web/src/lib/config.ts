export type {
  ServiceCategory,
  BookingStatus,
} from "@sohokari/api-types";
export { SERVICE_CATEGORIES, BOOKING_STATUSES } from "@sohokari/api-types";

export const BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://sohokari-backend.onrender.com";

export const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL ?? "wss://sohokari-backend.onrender.com/ws";

/** Server-only backend URL for BFF route handlers (falls back to public URL). */
export const SERVER_API_BASE_URL =
  process.env.API_BASE_URL ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "https://sohokari-backend.onrender.com";

export const API_TIMEOUT = 15000;

export const DEFAULT_LOCATION = {
  latitude: 23.8103,
  longitude: 90.4125,
};

export const NEARBY_RADIUS_KM = 10;

export const statusColor = (status: string): string => {
  const map: Record<string, string> = {
    REQUESTED: "#EF9F27",
    ACCEPTED: "#378ADD",
    IN_PROGRESS: "#8B5CF6",
    COMPLETED: "#1D9E75",
    REVIEWED: "#1D9E75",
    CANCELLED: "#9CA3AF",
    REJECTED: "#E24B4A",
  };
  return map[status] ?? "#94A3B8";
};
