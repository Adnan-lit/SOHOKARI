"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { aiApi } from "@/api/ai";
import { providersApi } from "@/api/providers";
import { usersApi } from "@/api/users";
import { ProviderCard } from "@/components/ProviderCard";
import { DEFAULT_LOCATION, SERVICE_CATEGORIES } from "@/lib/config";
import { useAuthStore } from "@/store/authStore";
import { useI18n } from "@/store/i18n";
import { categoryLabel } from "@/lib/category";

export default function CustomerHomePage() {
  const { name } = useAuthStore();
  const { t } = useI18n();
  const [coords, setCoords] = useState(DEFAULT_LOCATION);

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setCoords(next);
        void usersApi.updateLocation(next.latitude, next.longitude).catch(() => {});
      },
      () => {},
      { timeout: 8000 },
    );
  }, []);

  const nearby = useQuery({
    queryKey: ["nearby", coords],
    queryFn: () =>
      providersApi.getNearby({
        lat: coords.latitude,
        lng: coords.longitude,
        radius: 10,
      }),
  });

  const recommendations = useQuery({
    queryKey: ["recommendations", coords],
    queryFn: () =>
      aiApi.getRecommendations({
        lat: coords.latitude,
        lng: coords.longitude,
        limit: 6,
      }),
  });

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <section>
        <h1 className="text-3xl font-bold text-slate-900">
          {t("home.greeting")}, {name?.split(" ")[0] ?? "there"}
        </h1>
        <p className="mt-1 text-slate-500">{t("home.subGreeting")}</p>
        <Link
          href="/app/search"
          className="mt-4 flex w-full items-center rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-400 shadow-sm hover:border-emerald-300"
        >
          {t("home.searchPlaceholder")}
        </Link>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t("home.categories")}</h2>
          <Link href="/app/ai" className="text-sm font-medium text-emerald-600">
            {t("home.aiAssistant")} →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SERVICE_CATEGORIES.map((c) => (
            <Link
              key={c.key}
              href={`/app/search?category=${c.key}`}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-5 text-center font-medium text-slate-800 shadow-sm hover:border-emerald-300"
            >
              {categoryLabel(c.key, t)}
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t("home.nearbyProviders")}</h2>
          <Link href="/app/map" className="text-sm text-emerald-600">
            {t("home.mapView")}
          </Link>
        </div>
        {nearby.isLoading && <p className="text-slate-500">{t("common.loading")}</p>}
        {nearby.isError && (
          <p className="text-rose-600">Could not load nearby providers.</p>
        )}
        <div className="grid gap-3 md:grid-cols-2">
          {(nearby.data ?? recommendations.data ?? []).slice(0, 8).map((p) => (
            <ProviderCard key={p.providerId} provider={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
