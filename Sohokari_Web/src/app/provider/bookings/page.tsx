"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { bookingsApi } from "@/api/bookings";
import { StatusBadge } from "@/components/StatusBadge";
import { useI18n } from "@/store/i18n";
import { categoryLabel } from "@/lib/category";

export default function ProviderBookingsPage() {
  const { t } = useI18n();
  const bookings = useQuery({
    queryKey: ["provider-bookings-all"],
    queryFn: () => bookingsApi.getMy(undefined, 0, 50),
  });

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <h1 className="text-2xl font-bold">{t("bookings.title")}</h1>
      {bookings.isLoading && <p>{t("common.loading")}</p>}
      <div className="space-y-3">
        {(bookings.data ?? []).map((b) => (
          <Link
            key={b.bookingId}
            href={`/provider/bookings/${b.bookingId}`}
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-emerald-300"
          >
            <div>
              <p className="font-semibold">{b.customerName}</p>
              <p className="text-sm text-slate-500">
                {categoryLabel(b.serviceCategory, t)} · {b.scheduledDate} {b.scheduledTime}
              </p>
              <p className="text-sm text-slate-400">{b.address}</p>
            </div>
            <StatusBadge status={b.status} />
          </Link>
        ))}
      </div>
    </div>
  );
}
