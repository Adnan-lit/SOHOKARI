"use client";

import dynamic from "next/dynamic";

const MapPage = dynamic(() => import("./MapPageClient"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-[50vh] items-center justify-center text-slate-500">
      Loading map…
    </div>
  ),
});

export default function MapRoute() {
  return <MapPage />;
}
