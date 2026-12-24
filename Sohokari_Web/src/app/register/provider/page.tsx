"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { DEFAULT_LOCATION, SERVICE_CATEGORIES, type ServiceCategory } from "@/lib/config";
import { requiresTradeLicense } from "@sohokari/api-types";

export default function RegisterProviderPage() {
  const router = useRouter();
  const { registerProvider, loading } = useAuthStore();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    nid: "",
    tradeLicense: "",
    serviceCategory: "ELECTRICIAN" as ServiceCategory,
  });
  const [error, setError] = useState("");
  // Only some trades need a licence (the backend refuses sign-up without one for those).
  const licenceNeeded = requiresTradeLicense(form.serviceCategory);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      let lat = DEFAULT_LOCATION.latitude;
      let lng = DEFAULT_LOCATION.longitude;
      if (navigator.geolocation) {
        try {
          const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              timeout: 5000,
            }),
          );
          lat = pos.coords.latitude;
          lng = pos.coords.longitude;
        } catch {
          /* use default Dhaka */
        }
      }
      await registerProvider({
        ...form,
        latitude: lat,
        longitude: lng,
      });
      router.replace("/provider");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm"
      >
        <h1 className="text-2xl font-bold">Create provider account</h1>
        {error && (
          <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">
            {error}
          </p>
        )}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {(["name", "email", "phone", "password", "nid", "tradeLicense"] as const).map(
            (field) => (
              <label key={field} className="block text-sm font-medium capitalize text-slate-700">
                {field === "nid"
                  ? "NID"
                  : field === "tradeLicense"
                    ? licenceNeeded
                      ? "Trade License"
                      : "Trade License (optional)"
                    : field}
                <input
                  type={field === "password" ? "password" : field === "email" ? "email" : "text"}
                  required={field !== "tradeLicense" || licenceNeeded}
                  value={form[field]}
                  onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500"
                />
              </label>
            ),
          )}
        </div>
        <label className="mt-4 block text-sm font-medium text-slate-700">
          Service category
          <select
            value={form.serviceCategory}
            onChange={(e) =>
              setForm({
                ...form,
                serviceCategory: e.target.value as ServiceCategory,
              })
            }
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          >
            {SERVICE_CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full rounded-xl bg-emerald-500 py-3 font-semibold text-white hover:bg-emerald-400 disabled:opacity-60"
        >
          {loading ? "Creating..." : "Register as Provider"}
        </button>
        <p className="mt-4 text-center text-sm text-slate-500">
          <Link href="/login" className="text-emerald-600 hover:underline">
            Back to login
          </Link>
        </p>
      </form>
    </div>
  );
}
