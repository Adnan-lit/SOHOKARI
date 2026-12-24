"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { providersApi } from "@/api/providers";
import { bookingsApi } from "@/api/bookings";
import { StatusBadge } from "@/components/StatusBadge";
import { useI18n } from "@/store/i18n";

export default function ProviderDashboardPage() {
  const { t } = useI18n();
  const qc = useQueryClient();

  const profile = useQuery({
    queryKey: ["provider-me"],
    queryFn: () => providersApi.getMyProfile(),
  });

  const activity = useQuery({
    queryKey: ["activity"],
    queryFn: () => providersApi.getActivitySummary(),
  });

  const bookings = useQuery({
    queryKey: ["provider-bookings"],
    queryFn: () => bookingsApi.getMy(undefined, 0, 10),
  });

  const toggle = useMutation({
    mutationFn: () => providersApi.toggleAvailability(),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["provider-me"] }),
  });

  const p = profile.data;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">{t("provider.dashboard")}</h1>
          <p className="text-slate-500">{p?.name}</p>
        </div>
        <button
          type="button"
          onClick={() => toggle.mutate()}
          className={`rounded-xl px-4 py-2 font-semibold text-white ${
            p?.isAvailable ? "bg-emerald-500" : "bg-slate-400"
          }`}
        >
          {p?.isAvailable ? "Available" : "Unavailable"} — toggle
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Total bookings", activity.data?.totalBookings],
          ["Completed", activity.data?.completedBookings],
          ["Pending", activity.data?.pendingBookings],
          ["Avg rating", activity.data?.averageRating?.toFixed(1)],
        ].map(([label, value]) => (
          <div
            key={String(label)}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-bold">{value ?? "—"}</p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent bookings</h2>
          <Link href="/provider/bookings" className="text-sm text-emerald-600">
            View all
          </Link>
        </div>
        <div className="space-y-3">
          {(bookings.data ?? []).map((b) => (
            <Link
              key={b.bookingId}
              href={`/provider/bookings/${b.bookingId}`}
              className="flex items-center justify-between rounded-xl border border-slate-100 p-3 hover:bg-slate-50"
            >
              <div>
                <p className="font-medium">{b.customerName}</p>
                <p className="text-sm text-slate-500">
                  {b.scheduledDate} {b.scheduledTime}
                </p>
              </div>
              <StatusBadge status={b.status} />
            </Link>
          ))}
        </div>
      </section>

      {p?.verificationStatus === "REJECTED" && (
        <Link
          href="/provider/verification"
          className="block rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-800"
        >
          {t("provider.rejectedNotice")} →
        </Link>
      )}
      {p?.verificationStatus && p.verificationStatus !== "APPROVED" && p.verificationStatus !== "REJECTED" && (
        <Link
          href="/provider/verification"
          className="block rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-800"
        >
          Verification status: {p.verificationStatus} — complete verification →
        </Link>
      )}
    </div>
  );
}
