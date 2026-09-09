/**
 * Shared Sohokari API types (generated from openapi.json).
 * Regenerate: npm run generate && npm run build
 */
import type { components } from "./generated.js";

export type schemas = components["schemas"];

export type ServiceCategory = schemas["ServiceCategory"];
export type BookingStatus = schemas["BookingStatus"];
export type UserRole = schemas["UserRole"];
export type VerificationStatus = schemas["VerificationStatus"];
export type PaymentMethod = schemas["PaymentMethod"];
export type PaymentStatus = schemas["PaymentStatus"];
export type MessageType = schemas["MessageType"];

export type LoginRequest = schemas["LoginRequest"];
export type RegisterCustomerRequest = schemas["RegisterCustomerRequest"];
export type RegisterProviderRequest = schemas["RegisterProviderRequest"];
export type AuthResponse = schemas["AuthResponse"];

export type BookingResponse = schemas["BookingResponse"];
export type CreateBookingRequest = schemas["CreateBookingRequest"];
export type CreateBookingPayload = CreateBookingRequest;

export type ProviderProfileResponse = schemas["ProviderProfileResponse"];
export type ProviderSummaryResponse = schemas["ProviderSummaryResponse"];
export type PaymentResponse = schemas["PaymentResponse"];
export type ReviewResponse = schemas["ReviewResponse"];
export type ChatMessageResponse = schemas["ChatMessageResponse"];
export type ConversationResponse = schemas["ConversationResponse"];
export type RecommendationResponse = schemas["RecommendationResponse"];
export type AiChatResponse = schemas["AiChatResponse"];
export type EarningsResponse = schemas["EarningsResponse"];
export type ActivitySummaryResponse = schemas["ActivitySummaryResponse"];
export type ReputationResponse = schemas["ReputationResponse"];
export type UserProfileResponse = schemas["UserProfileResponse"];

export type ApiResponseEnvelope = schemas["ApiResponse"];

export type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

export type Page<T> = {
  content: T[];
  totalElements: number;
  totalPages: number;
  number?: number;
};

export const SERVICE_CATEGORIES: { key: ServiceCategory; label: string }[] = [
  { key: "ELECTRICIAN", label: "Electrician" },
  { key: "PLUMBER", label: "Plumber" },
  { key: "CLEANER", label: "Cleaner" },
  { key: "BUA", label: "House Maid" },
  { key: "AC_CLEANER", label: "AC Service" },
  { key: "REPAIRMAN", label: "Repairman" },
  { key: "TECHNICIAN", label: "Technician" },
  { key: "OTHER", label: "Other" },
];

export const BOOKING_STATUSES: BookingStatus[] = [
  "REQUESTED",
  "ACCEPTED",
  "IN_PROGRESS",
  "COMPLETED",
  "REVIEWED",
  "REJECTED",
  "CANCELLED",
];

export type * from "./generated.js";
