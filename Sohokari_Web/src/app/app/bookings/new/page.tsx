"use client";

import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { bookingsApi } from "@/api/bookings";
import { providersApi } from "@/api/providers";
import { useQuery } from "@tanstack/react-query";

function CreateBookingForm() {
  const router = useRouter();
  const params = useSearchParams();
  const providerId = params.get("providerId") ?? "";
  const category = params.get("category") ?? "";

  const profile = useQuery({
    queryKey: ["provider", providerId],
    queryFn: () => providersApi.getById(providerId),
    enabled: !!providerId,
  });

  const suggestions = useQuery({
    queryKey: ["schedule", providerId],
    queryFn: () => providersApi.getSchedulingSuggestions(providerId),
    enabled: !!providerId,
  });

  const [form, setForm] = useState({
    scheduledDate: "",
    scheduledTime: "10:00:00",
    address: "",
    notes: "",
    isUrgent: false,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const booking = await bookingsApi.create({
        providerId,
        serviceCategory: category || profile.data?.serviceCategory || "OTHER",
        scheduledDate: form.scheduledDate,
        scheduledTime: form.scheduledTime.length === 5
          ? `${form.scheduledTime}:00`
          : form.scheduledTime,
        address: form.address,
        notes: form.notes || undefined,
        isUrgent: form.isUrgent,
      });
      router.replace(`/app/bookings/${booking.bookingId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create booking");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-2xl font-bold">Book {profile.data?.name ?? "provider"}</h1>
      {error && (
        <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">{error}</p>
      )}
      {(suggestions.data?.suggestedSlots?.length ?? 0) > 0 && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm">
          <p className="font-medium text-emerald-800">Suggested slots</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {suggestions.data!.suggestedSlots.slice(0, 6).map((s) => (
              <button
                key={`${s.date}-${s.time}`}
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    scheduledDate: s.date,
                    scheduledTime: s.time.length === 5 ? `${s.time}:00` : s.time,
                  })
                }
                className="rounded-lg bg-white px-2 py-1 text-emerald-700 shadow-sm"
              >
                {s.date} {s.time}
              </button>
            ))}
          </div>
        </div>
      )}
      <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <label className="block text-sm font-medium">
          Date
          <input
            type="date"
            required
            value={form.scheduledDate}
            onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>
        <label className="block text-sm font-medium">
          Time
          <input
            type="time"
            required
            value={form.scheduledTime.slice(0, 5)}
            onChange={(e) =>
              setForm({ ...form, scheduledTime: `${e.target.value}:00` })
            }
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>
        <label className="block text-sm font-medium">
          Address
          <input
            required
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>
        <label className="block text-sm font-medium">
          Notes
          <textarea
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            rows={3}
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.isUrgent}
            onChange={(e) => setForm({ ...form, isUrgent: e.target.checked })}
          />
          Urgent request
        </label>
        <button
          type="submit"
          disabled={loading || !providerId}
          className="w-full rounded-xl bg-emerald-500 py-3 font-semibold text-white disabled:opacity-60"
        >
          {loading ? "Booking..." : "Confirm booking"}
        </button>
      </form>
    </div>
  );
}

export default function CreateBookingPage() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <CreateBookingForm />
    </Suspense>
  );
}
