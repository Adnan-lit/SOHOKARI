"use client";

import { useQuery } from "@tanstack/react-query";
import { providersApi } from "@/api/providers";
import { useI18n } from "@/store/i18n";

export default function ActivityPage() {
  const { t } = useI18n();
  const activity = useQuery({
    queryKey: ["activity"],
    queryFn: () => providersApi.getActivitySummary(),
  });
  const a = activity.data;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold">Activity summary</h1>
      {activity.isLoading && <p>{t("common.loading")}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          ["Total bookings", a?.totalBookings],
          ["Completed", a?.completedBookings],
          ["Cancelled", a?.cancelledBookings],
          ["Pending", a?.pendingBookings],
          ["Reviews received", a?.reviewsReceived],
          ["Average rating", a?.averageRating?.toFixed(1)],
        ].map(([label, value]) => (
          <div
            key={String(label)}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-bold">{value ?? "—"}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
