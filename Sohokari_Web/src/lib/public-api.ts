import { SERVICE_CATEGORIES, type ServiceCategory } from "@sohokari/api-types";
import type {
  ProviderProfileResponse,
  ProviderSummaryResponse,
  ReviewResponse,
} from "@sohokari/api-types";
import type { ApiResponse, Page } from "@sohokari/api-types";
import { serverApiBaseUrl } from "@/lib/env";

async function getJson<T>(
  path: string,
  init?: RequestInit & { next?: { revalidate?: number } },
): Promise<T | null> {
  // Outside the try, so a missing setting is an error and not "nothing found".
  const url = `${serverApiBaseUrl()}/api/v1${path}`;
  try {
    const res = await fetch(url, {
      ...init,
      next: init?.next ?? { revalidate: 60 },
      headers: { Accept: "application/json", ...(init?.headers ?? {}) },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as ApiResponse<T>;
    return json.data ?? null;
  } catch {
    return null;
  }
}

export async function fetchProvider(id: string) {
  return getJson<ProviderProfileResponse>(`/providers/${id}`);
}

export async function fetchProviderReviews(id: string) {
  const page = await getJson<Page<ReviewResponse>>(
    `/reviews/provider/${id}?page=0&size=10`,
  );
  return page?.content ?? [];
}

export async function searchProviders(params: {
  keyword?: string;
  category?: ServiceCategory;
}) {
  return (
    (await getJson<ProviderSummaryResponse[]>(`/providers/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        keyword: params.keyword,
        category: params.category,
        latitude: 23.8103,
        longitude: 90.4125,
        maxDistanceKm: 50,
      }),
      next: { revalidate: 30 },
    })) ?? []
  );
}

export { SERVICE_CATEGORIES };
