"use client";

import { FormEvent, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { providersApi } from "@/api/providers";
import { filesApi } from "@/api/files";
import { useI18n } from "@/store/i18n";

export default function VerificationPage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [nidImage, setNidImage] = useState("");
  const [tradeLicenseImage, setTradeLicenseImage] = useState("");
  const [msg, setMsg] = useState("");

  const profile = useQuery({
    queryKey: ["provider-me"],
    queryFn: () => providersApi.getMyProfile(),
  });

  const submit = useMutation({
    mutationFn: () =>
      providersApi.submitVerification({ nidImage, tradeLicenseImage }),
    onSuccess: () => {
      setMsg("Verification submitted");
      void qc.invalidateQueries({ queryKey: ["provider-me"] });
    },
    onError: (e: Error) => setMsg(e.message),
  });

  const upload = async (
    file: File | undefined,
    setter: (url: string) => void,
  ) => {
    if (!file) return;
    setMsg("");
    try {
      const url = await filesApi.uploadFile(file);
      setter(url);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Upload failed");
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="text-2xl font-bold">{t("provider.verification")}</h1>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm text-slate-500">Current status</p>
        <p className="text-lg font-semibold">
          {profile.data?.verificationStatus ?? "UNVERIFIED"}
        </p>
      </div>
      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          submit.mutate();
        }}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <label className="block text-sm font-medium">
          NID image
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="mt-1 block w-full text-sm"
            onChange={(e) => void upload(e.target.files?.[0], setNidImage)}
          />
          {nidImage && (
            <p className="mt-1 truncate text-xs text-emerald-600">{nidImage}</p>
          )}
        </label>
        <label className="block text-sm font-medium">
          Trade license image
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="mt-1 block w-full text-sm"
            onChange={(e) =>
              void upload(e.target.files?.[0], setTradeLicenseImage)
            }
          />
          {tradeLicenseImage && (
            <p className="mt-1 truncate text-xs text-emerald-600">
              {tradeLicenseImage}
            </p>
          )}
        </label>
        <button
          type="submit"
          disabled={!nidImage || !tradeLicenseImage || submit.isPending}
          className="w-full rounded-xl bg-emerald-500 py-3 font-semibold text-white disabled:opacity-60"
        >
          {t("common.submit")}
        </button>
        {msg && <p className="text-sm text-slate-600">{msg}</p>}
      </form>
    </div>
  );
}
