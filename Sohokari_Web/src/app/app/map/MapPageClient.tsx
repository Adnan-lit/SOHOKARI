"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { providersApi, type ProviderSummaryResponse } from "@/api/providers";
import {
  DEFAULT_LOCATION,
  SERVICE_CATEGORIES,
  type ServiceCategory,
} from "@/lib/config";
import { useI18n } from "@/store/i18n";
import { categoryLabel } from "@/lib/category";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { isVerified } from "@/lib/provider-status";

const MapView = dynamic(() => import("@/components/map/MapView"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center bg-slate-100 text-slate-500">
      Loading map…
    </div>
  ),
});

export default function MapPageClient() {
  const { t } = useI18n();
  const [center, setCenter] = useState(DEFAULT_LOCATION);
  const [category, setCategory] = useState<ServiceCategory | "">("");

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setCenter({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        }),
      () => {},
      { timeout: 8000 },
    );
  }, []);

  const nearby = useQuery({
    queryKey: ["map-nearby", center, category],
    queryFn: () =>
      providersApi.getNearby({
        lat: center.latitude,
        lng: center.longitude,
        radius: 15,
        category: category || undefined,
      }),
  });

  const markers = useMemo(
    () =>
      (nearby.data ?? []).filter(
        (
          p,
        ): p is ProviderSummaryResponse & {
          latitude: number;
          longitude: number;
        } => p.latitude != null && p.longitude != null,
      ),
    [nearby.data],
  );

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4 lg:h-[calc(100vh-6rem)] lg:flex-row">
      <div className="flex w-full flex-col gap-3 lg:w-80">
        <h1 className="text-2xl font-bold">Nearby map</h1>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as ServiceCategory | "")}
          className="rounded-lg border border-slate-300 px-3 py-2"
        >
          <option value="">{t("common.allCategories")}</option>
          {SERVICE_CATEGORIES.map((c) => (
            <option key={c.key} value={c.key}>
              {categoryLabel(c.key, t)}
            </option>
          ))}
        </select>
        <p className="text-sm text-slate-500">
          {(nearby.data ?? []).length} {t("map.nearby")}
        </p>
        <div className="max-h-64 space-y-2 overflow-y-auto lg:max-h-none lg:flex-1">
          {(nearby.data ?? []).map((p) => (
            <Link
              key={p.providerId}
              href={`/app/providers/${p.providerId}`}
              className="block rounded-xl border border-slate-200 bg-white p-3 text-sm hover:border-emerald-300"
            >
              <p className="flex items-center gap-1.5 font-semibold">
                {p.name}
                {isVerified(p) && <VerifiedBadge label={t("provider.verified")} />}
              </p>
              <p className="text-slate-500">
                {categoryLabel(p.serviceCategory, t)}
                {p.distanceKm != null ? ` · ${p.distanceKm.toFixed(1)} km` : ""}
              </p>
            </Link>
          ))}
        </div>
      </div>
      <div className="min-h-[360px] flex-1 overflow-hidden rounded-2xl border border-slate-200 shadow-sm lg:min-h-0">
        <MapView
          center={[center.latitude, center.longitude]}
          markers={markers.map((p) => ({
            id: p.providerId,
            lat: p.latitude!,
            lng: p.longitude!,
            label: p.name ?? "Provider",
            href: `/app/providers/${p.providerId}`,
          }))}
          onMove={(lat, lng) => setCenter({ latitude: lat, longitude: lng })}
        />
      </div>
    </div>
  );
}
