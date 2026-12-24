"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { providersApi, type ProviderProfileResponse } from "@/api/providers";
import { usersApi } from "@/api/users";
import { filesApi } from "@/api/files";
import { errorMessage } from "@/api/errors";
import { LocationPicker } from "@/components/map/LocationPicker";
import { MAX_PORTFOLIO, addPortfolioImage, removePortfolioImage } from "@/lib/portfolio";
import { useAuthStore } from "@/store/authStore";
import { useI18n } from "@/store/i18n";

const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";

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
  const setProfilePhoto = useAuthStore((s) => s.setProfilePhoto);
  const [busy, setBusy] = useState(false);
  const [mediaMsg, setMediaMsg] = useState<{ text: string; error: boolean } | null>(null);
  const portfolio = profile.data?.portfolio ?? [];
  // Fill the form once: saving a photo or the portfolio refreshes the profile and must not wipe what was typed.
  const filled = useRef(false);

  useEffect(() => {
    if (!profile.data || filled.current) return;
    filled.current = true;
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

  const runMedia = async (work: () => Promise<string>) => {
    setBusy(true);
    setMediaMsg(null);
    try {
      setMediaMsg({ text: await work(), error: false });
    } catch (err) {
      setMediaMsg({ text: errorMessage(err, "Upload failed"), error: true });
    } finally {
      setBusy(false);
    }
  };

  const savePortfolio = async (next: string[]) => {
    const saved = await providersApi.updateProfile({ portfolio: next });
    qc.setQueryData(["provider-me"], saved);
  };

  const pickedFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // so choosing the same file again still counts
    return file;
  };

  const onPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = pickedFile(e);
    if (!file) return;
    void runMedia(async () => {
      const url = await filesApi.uploadFile(file);
      await usersApi.updateProfile({ profilePhoto: url });
      setProfilePhoto(url);
      qc.setQueryData<ProviderProfileResponse>(["provider-me"], (old) => old && { ...old, profilePhoto: url });
      return t("profile.photoUpdated");
    });
  };

  const onAddPicture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = pickedFile(e);
    if (!file) return;
    if (portfolio.length >= MAX_PORTFOLIO) {
      setMediaMsg({ text: t("portfolio.full"), error: true });
      return;
    }
    void runMedia(async () => {
      const url = await filesApi.uploadFile(file);
      await savePortfolio(addPortfolioImage(portfolio, url));
      return t("portfolio.saved");
    });
  };

  const onRemovePicture = (url: string) => {
    if (!window.confirm(t("portfolio.confirmRemove"))) return;
    void runMedia(async () => {
      await savePortfolio(removePortfolioImage(portfolio, url));
      return t("portfolio.saved");
    });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">{t("profile.editProfile")}</h1>

      <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-900 text-2xl font-bold text-white">
            {profile.data?.profilePhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.data.profilePhoto} alt="" className="h-full w-full object-cover" />
            ) : (
              profile.data?.name?.charAt(0) ?? "?"
            )}
          </div>
          <div>
            <p className="text-sm font-medium">{t("profile.photo")}</p>
            <label
              className={`mt-1 inline-block text-sm text-emerald-600 ${busy ? "pointer-events-none opacity-60" : "cursor-pointer hover:underline"}`}
            >
              {t("profile.uploadPhoto")}
              <input type="file" accept={IMAGE_ACCEPT} className="hidden" disabled={busy} onChange={onPhoto} />
            </label>
          </div>
        </div>

        <div>
          <p className="text-sm font-medium">{t("portfolio.title")}</p>
          <p className="text-xs text-slate-500">{t("portfolio.hint").replace("{max}", String(MAX_PORTFOLIO))}</p>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {portfolio.map((src, i) => (
              <li key={`${i}-${src}`} className="overflow-hidden rounded-xl border border-slate-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`${t("portfolio.picture")} ${i + 1}`} className="aspect-square w-full object-cover" />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onRemovePicture(src)}
                  className="w-full py-1.5 text-xs text-rose-600 hover:bg-rose-50 disabled:opacity-60"
                >
                  {t("portfolio.remove")}
                </button>
              </li>
            ))}
            {portfolio.length < MAX_PORTFOLIO && (
              <li>
                <label
                  className={`flex aspect-square flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 text-sm text-slate-500 ${busy ? "pointer-events-none opacity-60" : "cursor-pointer hover:border-emerald-400 hover:text-emerald-600"}`}
                >
                  <span aria-hidden="true" className="text-2xl">+</span>
                  {busy ? t("common.uploading") : t("portfolio.add")}
                  <input type="file" accept={IMAGE_ACCEPT} className="hidden" disabled={busy} onChange={onAddPicture} />
                </label>
              </li>
            )}
          </ul>
          {portfolio.length >= MAX_PORTFOLIO && (
            <p className="mt-2 text-xs text-slate-500">{t("portfolio.full")}</p>
          )}
        </div>
        {mediaMsg && (
          <p className={`text-sm ${mediaMsg.error ? "text-rose-600" : "text-emerald-600"}`}>{mediaMsg.text}</p>
        )}
      </section>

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
