"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { DEFAULT_LOCATION } from "@/lib/config";

const MapView = dynamic(() => import("@/components/map/MapView"), { ssr: false });

export function LocationPicker({
  value,
  onChange,
}: {
  value?: { latitude: number; longitude: number };
  onChange: (v: { latitude: number; longitude: number }) => void;
}) {
  const [pos, setPos] = useState(value ?? DEFAULT_LOCATION);

  return (
    <div className="space-y-2">
      <div className="h-64 overflow-hidden rounded-xl border border-slate-200">
        <MapView
          center={[pos.latitude, pos.longitude]}
          pickMode
          markers={[
            {
              id: "pick",
              lat: pos.latitude,
              lng: pos.longitude,
              label: "Selected location",
            },
          ]}
          onPick={(lat, lng) => {
            const next = { latitude: lat, longitude: lng };
            setPos(next);
            onChange(next);
          }}
        />
      </div>
      <p className="text-xs text-slate-500">
        Click the map to set location · {pos.latitude.toFixed(5)},{" "}
        {pos.longitude.toFixed(5)}
      </p>
    </div>
  );
}
