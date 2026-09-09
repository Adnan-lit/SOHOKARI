import Link from "next/link";
import { SERVICE_CATEGORIES } from "@sohokari/api-types";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900 text-white">
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-16">
        <p className="mb-3 text-sm font-medium uppercase tracking-[0.2em] text-emerald-300">
          Local Service Marketplace
        </p>
        <h1 className="max-w-2xl text-5xl font-bold tracking-tight md:text-6xl">
          Sohokari
        </h1>
        <p className="mt-5 max-w-xl text-lg text-slate-300">
          Book electricians, plumbers, cleaners and more near you. Chat in
          real time, track bookings, and manage your service business — on the
          web.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href="/services"
            className="rounded-xl bg-emerald-500 px-6 py-3 font-semibold text-white hover:bg-emerald-400"
          >
            Browse services
          </Link>
          <Link
            href="/login"
            className="rounded-xl border border-white/30 px-6 py-3 font-semibold hover:bg-white/10"
          >
            Sign In
          </Link>
          <Link
            href="/register/customer"
            className="rounded-xl border border-white/30 px-6 py-3 font-semibold hover:bg-white/10"
          >
            Join as Customer
          </Link>
          <Link
            href="/register/provider"
            className="rounded-xl border border-white/30 px-6 py-3 font-semibold hover:bg-white/10"
          >
            Join as Provider
          </Link>
        </div>
        <div className="mt-12 flex flex-wrap gap-2">
          {SERVICE_CATEGORIES.slice(0, 6).map((c) => (
            <Link
              key={c.key}
              href={`/services?category=${c.key}`}
              className="rounded-full bg-white/10 px-3 py-1.5 text-sm text-emerald-100 hover:bg-white/20"
            >
              {c.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
