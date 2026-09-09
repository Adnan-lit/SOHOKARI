"use client";

import { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import Link from "next/link";

const icon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function MoveHandler({
  onMove,
}: {
  onMove?: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    dragend: (e) => {
      const c = e.target.getCenter();
      onMove?.(c.lat, c.lng);
    },
  });
  return null;
}

export default function MapView({
  center,
  markers,
  onMove,
  pickMode,
  onPick,
}: {
  center: [number, number];
  markers?: { id: string; lat: number; lng: number; label: string; href?: string }[];
  onMove?: (lat: number, lng: number) => void;
  pickMode?: boolean;
  onPick?: (lat: number, lng: number) => void;
}) {
  useEffect(() => {
    // Fix default icon paths in bundlers
  }, []);

  return (
    <MapContainer
      center={center}
      zoom={13}
      className="h-full w-full"
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MoveHandler onMove={onMove} />
      {pickMode && (
        <MapClickPicker onPick={onPick} />
      )}
      {(markers ?? []).map((m) => (
        <Marker key={m.id} position={[m.lat, m.lng]} icon={icon}>
          <Popup>
            {m.href ? (
              <Link href={m.href} className="font-medium text-emerald-700">
                {m.label}
              </Link>
            ) : (
              m.label
            )}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

function MapClickPicker({
  onPick,
}: {
  onPick?: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click: (e) => onPick?.(e.latlng.lat, e.latlng.lng),
  });
  return null;
}
