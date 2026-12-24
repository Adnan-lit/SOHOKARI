"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { providersApi } from "@/api/providers";
import { ProviderCard } from "@/components/ProviderCard";
import {
  DEFAULT_LOCATION,
  SERVICE_CATEGORIES,
  type ServiceCategory,
} from "@/lib/config";
import { useI18n } from "@/store/i18n";
import { categoryLabel } from "@/lib/category";

function SearchInner() {
  const params = useSearchParams();
  const { t } = useI18n();
  const initialCategory = (params.get("category") as ServiceCategory) || "";
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState<ServiceCategory | "">(initialCategory);
  const [query, setQuery] = useState({
    keyword: "",
    category: initialCategory as ServiceCategory | "",
  });

  const search = useQuery({
    queryKey: ["search", query],
    queryFn: () =>
      providersApi.search({
        keyword: query.keyword || undefined,
        category: query.category || undefined,
        latitude: DEFAULT_LOCATION.latitude,
        longitude: DEFAULT_LOCATION.longitude,
        maxDistanceKm: 25,
      }),
  });

  const title = query.category ? categoryLabel(query.category, t) : t("search.allServices");

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <h1 className="text-2xl font-bold">Search — {title}</h1>
      <form
        className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          setQuery({ keyword, category });
        }}
      >
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder={t("home.searchPlaceholder")}
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2"
        />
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
        <button
          type="submit"
          className="rounded-lg bg-slate-900 px-5 py-2 font-medium text-white"
        >
          {t("common.search")}
        </button>
      </form>
      {search.isLoading && <p>{t("common.loading")}</p>}
      <div className="grid gap-3 md:grid-cols-2">
        {(search.data ?? []).map((p) => (
          <ProviderCard key={p.providerId} provider={p} />
        ))}
      </div>
      {!search.isLoading && (search.data?.length ?? 0) === 0 && (
        <p className="text-slate-500">No providers found.</p>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<p className="p-8">Loading search…</p>}>
      <SearchInner />
    </Suspense>
  );
}
