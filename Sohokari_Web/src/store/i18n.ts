"use client";

import { create } from "zustand";

type Locale = "en" | "bn";

export const translations: Record<Locale, Record<string, string>> = {
  en: {
    "app.name": "Sohokari",
    "common.save": "Save Changes",
    "common.cancel": "Cancel",
    "common.confirm": "Confirm",
    "common.loading": "Loading...",
    "common.search": "Search",
    "common.logout": "Logout",
    "common.submit": "Submit",
    "home.greeting": "Hello",
    "home.subGreeting": "Find trusted services near you",
    "home.searchPlaceholder": "Search electrician, plumber…",
    "home.categories": "Categories",
    "home.nearbyProviders": "Nearby Providers",
    "home.aiAssistant": "AI Assistant",
    "auth.login": "Sign In",
    "auth.register": "Create Account",
    "auth.loginTitle": "Welcome back",
    "auth.loginSubtitle": "Sign in to your account",
    "bookings.title": "Bookings",
    "bookings.noBookings": "No bookings yet",
    "bookings.accept": "Accept",
    "bookings.reject": "Reject",
    "bookings.startService": "Start Service",
    "bookings.markComplete": "Mark Complete",
    "bookings.cancelBooking": "Cancel Booking",
    "bookings.leaveReview": "Leave a Review",
    "payment.title": "Payment / Invoice",
    "profile.title": "Profile",
    "profile.editProfile": "Edit Profile",
    "profile.language": "Language",
    "notif.title": "Notifications",
    "notif.markAllRead": "Mark all read",
    "notif.empty": "All caught up!",
    "map.nearby": "providers nearby",
    "chat.title": "Messages",
    "provider.dashboard": "Provider Dashboard",
    "provider.earnings": "Earnings",
    "provider.verification": "Verification",
    "provider.availability": "Availability",
    "admin.title": "Admin Dashboard",
    "admin.pending": "Pending Verifications",
    "category.ELECTRICIAN": "Electrician",
    "category.PLUMBER": "Plumber",
    "category.CLEANER": "Cleaner",
    "category.BUA": "House Maid",
    "category.AC_CLEANER": "AC Service",
    "category.REPAIRMAN": "Repairman",
    "category.TECHNICIAN": "Technician",
    "category.OTHER": "Other",
    "common.allCategories": "All categories",
    "search.allServices": "All services",
    "home.mapView": "Map view",
    "profile.unreadAlerts": "Unread alerts",
    "profile.uploadPhoto": "Upload photo",
  },
  bn: {
    "app.name": "সহকারী",
    "common.save": "সংরক্ষণ করুন",
    "common.cancel": "বাতিল",
    "common.confirm": "নিশ্চিত করুন",
    "common.loading": "লোড হচ্ছে...",
    "common.search": "খুঁজুন",
    "common.logout": "লগআউট",
    "common.submit": "জমা দিন",
    "home.greeting": "হ্যালো",
    "home.subGreeting": "আপনার কাছাকাছি বিশ্বস্ত সেবা খুঁজুন",
    "home.searchPlaceholder": "ইলেকট্রিশিয়ান, প্লাম্বার খুঁজুন…",
    "home.categories": "ক্যাটাগরি",
    "home.nearbyProviders": "কাছাকাছি প্রোভাইডার",
    "home.aiAssistant": "এআই সহকারী",
    "auth.login": "সাইন ইন",
    "auth.register": "অ্যাকাউন্ট তৈরি",
    "auth.loginTitle": "ফিরে আসার জন্য স্বাগতম",
    "auth.loginSubtitle": "আপনার অ্যাকাউন্টে সাইন ইন করুন",
    "bookings.title": "বুকিং",
    "bookings.noBookings": "এখনো কোনো বুকিং নেই",
    "bookings.accept": "গ্রহণ",
    "bookings.reject": "প্রত্যাখ্যান",
    "bookings.startService": "সেবা শুরু",
    "bookings.markComplete": "সম্পন্ন করুন",
    "bookings.cancelBooking": "বুকিং বাতিল",
    "bookings.leaveReview": "রিভিউ দিন",
    "payment.title": "পেমেন্ট / ইনভয়েস",
    "profile.title": "প্রোফাইল",
    "profile.editProfile": "প্রোফাইল সম্পাদনা",
    "profile.language": "ভাষা",
    "notif.title": "নোটিফিকেশন",
    "notif.markAllRead": "সব পঠিত করুন",
    "notif.empty": "সব দেখা হয়ে গেছে!",
    "map.nearby": "কাছাকাছি প্রোভাইডার",
    "chat.title": "বার্তা",
    "provider.dashboard": "প্রোভাইডার ড্যাশবোর্ড",
    "provider.earnings": "আয়",
    "provider.verification": "যাচাইকরণ",
    "provider.availability": "উপলব্ধতা",
    "admin.title": "অ্যাডমিন ড্যাশবোর্ড",
    "admin.pending": "মুলতুবি যাচাইকরণ",
    "category.ELECTRICIAN": "ইলেকট্রিশিয়ান",
    "category.PLUMBER": "প্লাম্বার",
    "category.CLEANER": "ক্লিনার",
    "category.BUA": "গৃহকর্মী",
    "category.AC_CLEANER": "এসি সার্ভিস",
    "category.REPAIRMAN": "মেরামতকারী",
    "category.TECHNICIAN": "টেকনিশিয়ান",
    "category.OTHER": "অন্যান্য",
    "common.allCategories": "সব ক্যাটাগরি",
    "search.allServices": "সব সেবা",
    "home.mapView": "ম্যাপে দেখুন",
    "profile.unreadAlerts": "অপঠিত নোটিফিকেশন",
    "profile.uploadPhoto": "ছবি আপলোড করুন",
  },
};

const LOCALE_KEY = "sohokari_locale";

interface I18nState {
  locale: Locale;
  t: (key: string) => string;
  setLocale: (locale: Locale) => void;
  hydrate: () => void;
}

export const useI18n = create<I18nState>((set, get) => ({
  locale: "en",
  t: (key) => translations[get().locale][key] ?? key,
  setLocale: (locale) => {
    localStorage.setItem(LOCALE_KEY, locale);
    set({ locale });
  },
  hydrate: () => {
    const saved = localStorage.getItem(LOCALE_KEY) as Locale | null;
    if (saved === "en" || saved === "bn") set({ locale: saved });
  },
}));
