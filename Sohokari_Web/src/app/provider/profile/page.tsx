"use client";

import { FormEvent, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { providersApi } from "@/api/providers";
import { LocationPicker } from "@/components/map/LocationPicker";
import { useI18n } from "@/store/i18n";

export default function ProviderProfileEditPage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const profile = useQuery({
    queryKey: ["provider-me"],
    queryFn: () => providersApi.getMyProfile(),
  });

  const [form, setForm] = useState({
    bio: "",
    hourlyRate: "",
    serviceArea: "",
    skills: "",
    paymentMobileNumber: "",
  });
  const [location, setLocation] = useState<
    { latitude: number; longitude: number } | undefined
  >();
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!profile.data) return;
    setForm({
      bio: profile.data.bio ?? "",
      hourlyRate: String(profile.data.hourlyRate ?? ""),
      serviceArea: profile.data.serviceArea ?? "",
      skills: (profile.data.skills ?? []).join(", "),
      paymentMobileNumber: profile.data.paymentMobileNumber ?? "",
    });
    if (profile.data.latitude != null && profile.data.longitude != null) {
      setLocation({
        latitude: profile.data.latitude,
        longitude: profile.data.longitude,
      });
    }
  }, [profile.data]);

  const save = useMutation({
    mutationFn: () =>
      providersApi.updateProfile({
        bio: form.bio || undefined,
        hourlyRate: form.hourlyRate ? Number(form.hourlyRate) : undefined,
        serviceArea: form.serviceArea || undefined,
        skills: form.skills
          ? form.skills.split(",").map((s) => s.trim()).filter(Boolean)
          : undefined,
        paymentMobileNumber: form.paymentMobileNumber || undefined,
        latitude: location?.latitude,
        longitude: location?.longitude,
      }),
    onSuccess: () => {
      setMsg("Profile saved");
      void qc.invalidateQueries({ queryKey: ["provider-me"] });
    },
    onError: (e: Error) => setMsg(e.message),
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">{t("profile.editProfile")}</h1>
      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          save.mutate();
        }}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <label className="block text-sm font-medium">
          Bio
          <textarea
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="mt-1 w-full rounded-lg border px-3 py-2"
            rows={3}
          />
        </label>
        <label className="block text-sm font-medium">
          Hourly rate (৳)
          <input
            type="number"
            value={form.hourlyRate}
            onChange={(e) => setForm({ ...form, hourlyRate: e.target.value })}
            className="mt-1 w-full rounded-lg border px-3 py-2"
          />
        </label>
        <label className="block text-sm font-medium">
          Service area
          <input
            value={form.serviceArea}
            onChange={(e) => setForm({ ...form, serviceArea: e.target.value })}
            className="mt-1 w-full rounded-lg border px-3 py-2"
          />
        </label>
        <label className="block text-sm font-medium">
          Skills (comma-separated)
          <input
            value={form.skills}
            onChange={(e) => setForm({ ...form, skills: e.target.value })}
            className="mt-1 w-full rounded-lg border px-3 py-2"
          />
        </label>
        <label className="block text-sm font-medium">
          Payment mobile number
          <input
            value={form.paymentMobileNumber}
            onChange={(e) =>
              setForm({ ...form, paymentMobileNumber: e.target.value })
            }
            className="mt-1 w-full rounded-lg border px-3 py-2"
          />
        </label>
        <div>
          <p className="mb-2 text-sm font-medium">Service location</p>
          <LocationPicker value={location} onChange={setLocation} />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-slate-900 px-5 py-3 font-semibold text-white"
        >
          {t("common.save")}
        </button>
        {msg && <p className="text-sm text-emerald-600">{msg}</p>}
      </form>
    </div>
  );
}
