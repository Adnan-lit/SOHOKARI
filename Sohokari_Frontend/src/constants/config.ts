export type {
  ServiceCategory,
  BookingStatus,
} from "@sohokari/api-types";
export { BOOKING_STATUSES } from "@sohokari/api-types";
import {
  SERVICE_CATEGORIES as BASE_CATEGORIES,
  type ServiceCategory,
} from "@sohokari/api-types";

/** UI icons (Ionicons names) — kept on the client, not in shared API types. */
const CATEGORY_ICONS: Record<ServiceCategory, string> = {
  ELECTRICIAN: "flash",
  PLUMBER: "water",
  CLEANER: "sparkles",
  BUA: "home",
  AC_CLEANER: "snow",
  REPAIRMAN: "construct",
  TECHNICIAN: "hardware-chip-outline",
  OTHER: "ellipsis-horizontal",
};

export const SERVICE_CATEGORIES = BASE_CATEGORIES.map((c) => ({
  ...c,
  icon: CATEGORY_ICONS[c.key],
}));

export const BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? "https://sohokari-backend.onrender.com";

export const WS_URL =
  process.env.EXPO_PUBLIC_WS_URL ?? "wss://sohokari-backend.onrender.com/ws";

export const API_TIMEOUT = 15000;

export const DEFAULT_LOCATION = {
  latitude: 23.8103,
  longitude: 90.4125,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

export const NEARBY_RADIUS_KM = 10;
