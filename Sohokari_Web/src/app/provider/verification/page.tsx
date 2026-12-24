"use client";

import { FormEvent, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { providersApi } from "@/api/providers";
import { filesApi } from "@/api/files";
import { verificationState } from "@/lib/verification";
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
      setNidImage("");
      setTradeLicenseImage("");
      setMsg("");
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

  if (profile.isLoading) return <p>{t("common.loading")}</p>;

  const status = profile.data?.verificationStatus ?? "UNVERIFIED";
  const note = profile.data?.verificationNote?.trim();
  const state = verificationState(status, profile.data?.serviceCategory, {
    nid: !!nidImage,
    licence: !!tradeLicenseImage,
  });

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="text-2xl font-bold">{t("provider.verification")}</h1>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm text-slate-500">Current status</p>
        <p className="text-lg font-semibold">{status}</p>
        {status === "PENDING_REVIEW" && (
          <p className="mt-2 text-sm text-slate-600">{t("verification.underReview")}</p>
        )}
        {status === "APPROVED" && (
          <p className="mt-2 text-sm text-emerald-700">{t("verification.approved")}</p>
        )}
        {status === "REJECTED" && (
          <>
            {note && (
              <p className="mt-2 text-sm text-rose-600">
                {t("verification.reason")}: {note}
              </p>
            )}
            <p className="mt-2 text-sm text-slate-600">{t("verification.sendAgain")}</p>
          </>
        )}
      </div>
      {!state.locked && (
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
              <span className="mt-1 block text-xs text-emerald-600">{t("verification.uploaded")}</span>
            )}
          </label>
          <label className="block text-sm font-medium">
            Trade license image
            {!state.needsLicence && ` ${t("verification.optional")}`}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="mt-1 block w-full text-sm"
              onChange={(e) =>
                void upload(e.target.files?.[0], setTradeLicenseImage)
              }
            />
            {tradeLicenseImage && (
              <span className="mt-1 block text-xs text-emerald-600">{t("verification.uploaded")}</span>
            )}
          </label>
          <button
            type="submit"
            disabled={!state.canSubmit || submit.isPending}
            className="w-full rounded-xl bg-emerald-500 py-3 font-semibold text-white disabled:opacity-60"
          >
            {t("common.submit")}
          </button>
          {msg && <p className="text-sm text-rose-600">{msg}</p>}
        </form>
      )}
    </div>
  );
}
