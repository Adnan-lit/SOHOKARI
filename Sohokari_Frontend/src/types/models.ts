export type {
  UserRole,
  LoginRequest,
  RegisterCustomerRequest,
  RegisterProviderRequest,
  BookingStatus,
  ServiceCategory,
} from "@sohokari/api-types";

// Legacy shape aliases used by older screens (kept for compatibility)
export type Provider = {
  _id: string;
  name: string;
  serviceCategory: import("@sohokari/api-types").ServiceCategory;
  available: boolean;
  rating?: number;
  distance?: number;
  hourlyRate?: number;
  bio?: string;
  totalReviews?: number;
  serviceArea?: string;
  phone?: string;
  skills?: string[];
};

export type Customer = {
  _id: string;
  name: string;
  phone?: string;
};

export type Booking = {
  _id: string;
  providerId: string | Provider;
  customerId: string | Customer;
  serviceCategory: import("@sohokari/api-types").ServiceCategory;
  status: import("@sohokari/api-types").BookingStatus;
  scheduledDate: string;
  scheduledTime?: string;
  address: string;
  notes?: string;
};

export type Review = {
  _id: string;
  providerId: string | Provider;
  customerId: string | Customer;
  overallSatisfaction: number;
  reviewText?: string;
};

export type Reputation = {
  averageRating: number;
  totalJobs?: number;
  categoryScores?: Record<string, number>;
  badges: string[];
};

export type ChatMessage = {
  _id: string;
  bookingId: string;
  senderId: string;
  receiverId: string;
  content: string;
  messageType: "TEXT" | "IMAGE" | "SYSTEM";
  createdAt: string;
};

export type Conversation = {
  bookingId: string;
  participant?: { _id?: string; name?: string };
  lastMessage?: { content?: string; createdAt?: string };
  unreadCount: number;
};

export type Notification = {
  _id: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
};
