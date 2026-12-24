"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { providersApi } from "@/api/providers";
import { reviewsApi } from "@/api/reviews";
import { categoryLabel } from "@/lib/category";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { PortfolioGrid } from "@/components/PortfolioGrid";
import { canBook, isVerified } from "@/lib/provider-status";
import { useI18n } from "@/store/i18n";

export default function ProviderProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useI18n();

  const profile = useQuery({
    queryKey: ["provider", id],
    queryFn: () => providersApi.getById(id),
    enabled: !!id,
  });

  const reviews = useQuery({
    queryKey: ["provider-reviews", id],
    queryFn: () => reviewsApi.getByProvider(id),
    enabled: !!id,
  });

  const reputation = useQuery({
    queryKey: ["provider-rep", id],
    queryFn: () => providersApi.getReputation(id),
    enabled: !!id,
  });

  if (profile.isLoading) return <p>Loading...</p>;
  if (profile.isError || !profile.data)
    return <p className="text-rose-600">Provider not found.</p>;

  const p = profile.data;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="flex flex-wrap items-center gap-2 text-3xl font-bold">
              {p.name}
              {isVerified(p) && <VerifiedBadge label={t("provider.verified")} />}
            </h1>
            <p className="mt-1 text-slate-500">
              {categoryLabel(p.serviceCategory, t)}
              {p.hourlyRate != null ? ` · ৳${p.hourlyRate}/hr` : ""}
            </p>
            <p className="mt-2 text-amber-600">
              ★ {(p.averageRating ?? reputation.data?.averageRating ?? 0).toFixed(1)} ·{" "}
              {p.totalReviews ?? reputation.data?.totalReviews ?? 0} reviews
            </p>
            {p.badges && p.badges.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {p.badges.map((b) => (
                  <span
                    key={b}
                    className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700"
                  >
                    {b}
                  </span>
                ))}
              </div>
            )}
          </div>
          {canBook(p) ? (
            <Link
              href={`/app/bookings/new?providerId=${p.providerId}&category=${p.serviceCategory}`}
              className="rounded-xl bg-emerald-500 px-5 py-3 font-semibold text-white hover:bg-emerald-400"
            >
              Book now
            </Link>
          ) : (
            <p className="text-sm font-medium text-slate-500">{t("provider.notTakingBookings")}</p>
          )}
        </div>
        {p.bio && <p className="mt-4 text-slate-600">{p.bio}</p>}
        {p.skills && p.skills.length > 0 && (
          <p className="mt-3 text-sm text-slate-500">
            Skills: {p.skills.join(", ")}
          </p>
        )}
      </div>

      <PortfolioGrid images={p.portfolio} title={t("portfolio.title")} alt={t("portfolio.picture")} />

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Reviews</h2>
        <div className="mt-4 space-y-4">
          {(reviews.data ?? []).map((r) => (
            <div key={r.reviewId} className="border-b border-slate-100 pb-3 last:border-0">
              <div className="flex justify-between">
                <span className="font-medium">{r.customerName}</span>
                <span className="text-amber-600">★ {r.averageRating.toFixed(1)}</span>
              </div>
              {r.reviewText && (
                <p className="mt-1 text-sm text-slate-600">{r.reviewText}</p>
              )}
            </div>
          ))}
          {(reviews.data?.length ?? 0) === 0 && (
            <p className="text-slate-500">No reviews yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
