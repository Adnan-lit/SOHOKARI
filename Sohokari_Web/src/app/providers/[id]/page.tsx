import type { Metadata } from "next";
import Link from "next/link";
import { fetchProvider, fetchProviderReviews } from "@/lib/public-api";
import { categoryLabel } from "@/lib/category";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { PortfolioGrid } from "@/components/PortfolioGrid";
import { canBook, isVerified } from "@/lib/provider-status";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const provider = await fetchProvider(id);
  if (!provider) {
    return { title: "Provider not found" };
  }
  const category = categoryLabel(provider.serviceCategory) || "Service";
  const title = `${provider.name} · ${category}`;
  const description =
    provider.bio?.slice(0, 155) ||
    `Book ${provider.name} for ${category} on Sohokari.`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "profile",
      images: provider.profilePhoto ? [{ url: provider.profilePhoto }] : undefined,
    },
  };
}

export default async function PublicProviderPage({ params }: Props) {
  const { id } = await params;
  const [provider, reviews] = await Promise.all([
    fetchProvider(id),
    fetchProviderReviews(id),
  ]);

  if (!provider) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-2xl font-bold">Provider not found</h1>
        <Link href="/services" className="mt-4 inline-block text-emerald-600">
          Browse services
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
          <Link href="/" className="text-lg font-bold text-slate-900">
            Sohokari
          </Link>
          <Link
            href="/login"
            className="rounded-lg bg-emerald-500 px-3 py-2 text-sm font-semibold text-white"
          >
            Sign in to book
          </Link>
        </div>
      </header>

      <article className="mx-auto max-w-3xl space-y-6 px-4 py-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="flex flex-wrap items-center gap-2 text-3xl font-bold text-slate-900">
            {provider.name}
            {isVerified(provider) && <VerifiedBadge />}
          </h1>
          <p className="mt-2 text-slate-600">
            {categoryLabel(provider.serviceCategory) || "Service"}
            {provider.hourlyRate != null ? ` · ৳${provider.hourlyRate}/hr` : ""}
          </p>
          <p className="mt-2 text-amber-600">
            ★ {(provider.averageRating ?? 0).toFixed(1)} ·{" "}
            {provider.totalReviews ?? 0} reviews
            {provider.isAvailable ? " · Available" : " · Busy"}
          </p>
          {provider.bio && (
            <p className="mt-4 leading-relaxed text-slate-700">{provider.bio}</p>
          )}
          {provider.skills && provider.skills.length > 0 && (
            <p className="mt-3 text-sm text-slate-500">
              Skills: {provider.skills.join(", ")}
            </p>
          )}
          {canBook(provider) ? (
            <Link
              href={`/login?next=/app/providers/${provider.providerId}`}
              className="mt-6 inline-flex rounded-xl bg-emerald-500 px-5 py-3 font-semibold text-white"
            >
              Sign in to book
            </Link>
          ) : (
            <p className="mt-6 text-sm font-medium text-slate-500">Not taking bookings right now</p>
          )}
        </div>

        <PortfolioGrid images={provider.portfolio} />

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Reviews</h2>
          <div className="mt-4 space-y-4">
            {reviews.map((r) => (
              <div
                key={r.reviewId}
                className="border-b border-slate-100 pb-3 last:border-0"
              >
                <div className="flex justify-between">
                  <span className="font-medium">{r.customerName}</span>
                  <span className="text-amber-600">
                    ★ {(r.averageRating ?? 0).toFixed(1)}
                  </span>
                </div>
                {r.reviewText && (
                  <p className="mt-1 text-sm text-slate-600">{r.reviewText}</p>
                )}
              </div>
            ))}
            {reviews.length === 0 && (
              <p className="text-slate-500">No reviews yet.</p>
            )}
          </div>
        </section>
      </article>
    </main>
  );
}
