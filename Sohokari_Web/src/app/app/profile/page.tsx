"use client";

import { FormEvent, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationsApi } from "@/api/chat";
import { usersApi } from "@/api/users";
import { filesApi } from "@/api/files";
import { useAuthStore } from "@/store/authStore";
import { useI18n } from "@/store/i18n";
import { profileForm } from "@/lib/profile-form";

export default function ProfilePage() {
  const { name, email, profilePhoto, setName, setProfilePhoto } =
    useAuthStore();
  const { t, locale, setLocale } = useI18n();
  const qc = useQueryClient();
  const me = useQuery({ queryKey: ["user-profile"], queryFn: () => usersApi.me() });
  // What the person typed; until then the form shows the account's values, once they arrive.
  const [edits, setEdits] = useState<{ name: string; phone: string } | null>(null);
  const form = edits ?? profileForm(me.data, name);
  const [msg, setMsg] = useState("");

  const unread = useQuery({
    queryKey: ["unread"],
    queryFn: () => notificationsApi.getUnreadCount(),
  });

  const save = useMutation({
    mutationFn: () =>
      usersApi.updateProfile({
        name: form.name || undefined,
        phone: form.phone || undefined,
      }),
    onSuccess: (data) => {
      setName(data.name);
      qc.setQueryData(["user-profile"], data);
      setEdits(null);
      setMsg("Profile updated");
    },
    onError: (e: Error) => setMsg(e.message),
  });

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await filesApi.uploadFile(file);
      await usersApi.updateProfile({ profilePhoto: url });
      setProfilePhoto(url);
      setMsg("Photo updated");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Upload failed");
    }
  };

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-2xl font-bold">{t("profile.title")}</h1>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-slate-900 text-2xl font-bold text-white">
            {profilePhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profilePhoto} alt="" className="h-full w-full object-cover" />
            ) : (
              name?.charAt(0) ?? "?"
            )}
          </div>
          <div>
            <p className="font-semibold">{name}</p>
            <p className="text-sm text-slate-500">{email}</p>
            <p className="text-xs text-slate-400">
              {t("profile.unreadAlerts")}: {unread.data ?? 0}
            </p>
          </div>
        </div>
        <label className="mt-4 inline-block cursor-pointer text-sm text-emerald-600 hover:underline">
          {t("profile.uploadPhoto")}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onUpload} />
        </label>
      </div>

      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          save.mutate();
        }}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="font-semibold">{t("profile.editProfile")}</h2>
        <input
          value={form.name}
          onChange={(e) => setEdits({ ...form, name: e.target.value })}
          className="w-full rounded-lg border px-3 py-2"
          placeholder="Name"
        />
        <input
          value={form.phone}
          onChange={(e) => setEdits({ ...form, phone: e.target.value })}
          className="w-full rounded-lg border px-3 py-2"
          placeholder="Phone"
        />
        <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-white">
          {t("common.save")}
        </button>
        {msg && <p className="text-sm text-emerald-600">{msg}</p>}
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="font-semibold">{t("profile.language")}</p>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => setLocale("en")}
            className={`rounded-lg px-3 py-2 text-sm ${locale === "en" ? "bg-slate-900 text-white" : "bg-slate-100"}`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLocale("bn")}
            className={`rounded-lg px-3 py-2 text-sm ${locale === "bn" ? "bg-slate-900 text-white" : "bg-slate-100"}`}
          >
            বাংলা
          </button>
        </div>
      </div>
    </div>
  );
}
