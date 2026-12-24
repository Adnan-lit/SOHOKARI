import type { Metadata } from "next";
import Link from "next/link";
import {
  SERVICE_CATEGORIES,
  searchProviders,
} from "@/lib/public-api";
import type { ServiceCategory } from "@sohokari/api-types";
import { categoryLabel } from "@/lib/category";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { isVerified } from "@/lib/provider-status";

export const metadata: Metadata = {
  title: "Find local services",
  description:
    "Search electricians, plumbers, cleaners and more near you on Sohokari.",
  openGraph: {
    title: "Find local services · Sohokari",
    description:
      "Search trusted local service providers across Bangladesh.",
  },
};

type Props = {
  searchParams: Promise<{ q?: string; category?: string }>;
};

export default async function ServicesPage({ searchParams }: Props) {
  const sp = await searchParams;
  const category = (sp.category as ServiceCategory | undefined) || undefined;
  const keyword = sp.q?.trim() || undefined;
  const providers = await searchProviders({ keyword, category });

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link href="/" className="text-lg font-bold">
            Sohokari
          </Link>
          <div className="flex gap-3 text-sm">
            <Link href="/login" className="text-slate-600 hover:text-slate-900">
              Sign in
            </Link>
            <Link
              href="/register/customer"
              className="rounded-lg bg-emerald-500 px-3 py-2 font-semibold text-white"
            >
              Join
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Find a service</h1>
          <p className="mt-2 text-slate-600">
            Browse trusted providers. Sign in to book and chat.
          </p>
        </div>

        <form className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row">
          <input
            name="q"
            defaultValue={keyword ?? ""}
            placeholder="Search electrician, plumber…"
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2"
          />
          <select
            name="category"
            defaultValue={category ?? ""}
            className="rounded-lg border border-slate-300 px-3 py-2"
          >
            <option value="">All categories</option>
            {SERVICE_CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-5 py-2 font-medium text-white"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {SERVICE_CATEGORIES.map((c) => (
            <Link
              key={c.key}
              href={`/services?category=${c.key}`}
              className={`rounded-full px-3 py-1.5 text-sm ${
                category === c.key
                  ? "bg-emerald-500 text-white"
                  : "bg-white text-slate-700 ring-1 ring-slate-200"
              }`}
            >
              {c.label}
            </Link>
          ))}
        </div>

        <p className="text-sm text-slate-500">
          {providers.length} provider{providers.length === 1 ? "" : "s"} found
        </p>

        <ul className="grid gap-3 md:grid-cols-2">
          {providers.map((p) => (
            <li key={p.providerId}>
              <Link
                href={`/providers/${p.providerId}`}
                className="block rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-emerald-300"
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="flex items-center gap-1.5 font-semibold text-slate-900">
                    {p.name}
                    {isVerified(p) && <VerifiedBadge />}
                  </h2>
                  <span className="text-sm text-amber-600">
                    ★ {(p.averageRating ?? 0).toFixed(1)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  {categoryLabel(p.serviceCategory) || "Service"}
                  {p.hourlyRate != null ? ` · ৳${p.hourlyRate}/hr` : ""}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
