"use client";

import Link from "next/link";
import type { ProviderSummaryResponse } from "@/api/providers";
import type { RecommendationResponse } from "@/api/ai";
import { categoryLabel } from "@/lib/category";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { isVerified } from "@/lib/provider-status";
import { useI18n } from "@/store/i18n";

type CardProvider = ProviderSummaryResponse | RecommendationResponse;

export function ProviderCard({ provider }: { provider: CardProvider }) {
  const { t } = useI18n();
  return (
    <Link
      href={`/app/providers/${provider.providerId}`}
      className="block rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-emerald-300 hover:shadow-md"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-900 text-lg font-bold text-white">
          {provider.name?.charAt(0) ?? "?"}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <h3 className="truncate font-semibold text-slate-900">
                {provider.name}
              </h3>
              {isVerified(provider) && <VerifiedBadge label={t("provider.verified")} />}
            </div>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                provider.isAvailable
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              {provider.isAvailable ? "Available" : "Busy"}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {categoryLabel(provider.serviceCategory, t)}
            {provider.hourlyRate != null ? ` · ৳${provider.hourlyRate}/hr` : ""}
          </p>
          <p className="mt-1 text-sm text-amber-600">
            ★ {(provider.averageRating ?? 0).toFixed(1)}
            {"distanceKm" in provider && provider.distanceKm != null
              ? ` · ${provider.distanceKm.toFixed(1)} km`
              : ""}
          </p>
        </div>
      </div>
    </Link>
  );
}
