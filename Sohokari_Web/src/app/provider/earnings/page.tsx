"use client";

import { useQuery } from "@tanstack/react-query";
import { providersApi } from "@/api/providers";
import { useI18n } from "@/store/i18n";

export default function EarningsPage() {
  const { t } = useI18n();
  const earnings = useQuery({
    queryKey: ["earnings"],
    queryFn: () => providersApi.getEarnings(),
  });

  const e = earnings.data;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold">{t("provider.earnings")}</h1>
      {earnings.isLoading && <p>{t("common.loading")}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          ["Total earnings", e ? `৳${e.totalEarnings}` : "—"],
          ["Recent earnings", e ? `৳${e.recentEarnings}` : "—"],
          ["Completed jobs", e?.totalCompleted ?? "—"],
          ["Hourly rate", e ? `৳${e.hourlyRate}` : "—"],
        ].map(([label, value]) => (
          <div
            key={String(label)}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
