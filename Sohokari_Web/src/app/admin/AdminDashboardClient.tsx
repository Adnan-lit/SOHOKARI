"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApi } from "@/api/admin";
import { useI18n } from "@/store/i18n";
import { categoryLabel } from "@/lib/category";

export default function AdminDashboardClient() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [reasons, setReasons] = useState<Record<string, string>>({});

  const pending = useQuery({
    queryKey: ["admin-pending"],
    queryFn: () => adminApi.getPendingVerifications(),
  });

  const approve = useMutation({
    mutationFn: (id: string) => adminApi.approveVerification(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-pending"] }),
  });

  const reject = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      adminApi.rejectVerification(id, reason),
    onSuccess: (_data, { id }) => {
      setReasons((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      void qc.invalidateQueries({ queryKey: ["admin-pending"] });
    },
  });
  const busy = approve.isPending || reject.isPending;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{t("admin.pending")}</h1>
      {pending.isLoading && <p>{t("common.loading")}</p>}
      {(pending.data?.length ?? 0) === 0 && !pending.isLoading && (
        <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500 shadow-sm">
          No pending verifications.
        </p>
      )}
      <div className="space-y-4">
        {(pending.data ?? []).map((p) => (
          <div
            key={p.providerId}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold">{p.name}</h2>
                <p className="text-sm text-slate-500">
                  {p.email} · {p.phone}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  {categoryLabel(p.serviceCategory, t)} · status {p.verificationStatus}
                </p>
                <div className="mt-3 flex flex-wrap gap-3 text-sm">
                  {p.nidImage && (
                    <a
                      href={p.nidImage}
                      target="_blank"
                      rel="noreferrer"
                      className="text-emerald-600 hover:underline"
                    >
                      View NID
                    </a>
                  )}
                  {p.tradeLicenseImage && (
                    <a
                      href={p.tradeLicenseImage}
                      target="_blank"
                      rel="noreferrer"
                      className="text-emerald-600 hover:underline"
                    >
                      View trade license
                    </a>
                  )}
                </div>
              </div>
              <div className="flex w-full max-w-xs flex-col gap-2">
                <input
                  value={reasons[p.providerId] ?? ""}
                  onChange={(e) => setReasons({ ...reasons, [p.providerId]: e.target.value })}
                  placeholder={t("admin.reasonPlaceholder")}
                  aria-label={t("admin.reasonPlaceholder")}
                  maxLength={300}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm(t("admin.confirmApprove").replace("{name}", p.name))) {
                        approve.mutate(p.providerId);
                      }
                    }}
                    className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    {t("admin.approve")}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm(t("admin.confirmReject").replace("{name}", p.name))) {
                        reject.mutate({ id: p.providerId, reason: reasons[p.providerId] });
                      }
                    }}
                    className="rounded-lg border border-rose-300 px-4 py-2 text-sm text-rose-600 disabled:opacity-60"
                  >
                    {t("admin.reject")}
                  </button>
                </div>
              </div>
            </div>
            {approve.isError && approve.variables === p.providerId && (
              <p className="mt-3 text-sm text-rose-600">{(approve.error as Error).message}</p>
            )}
            {reject.isError && reject.variables?.id === p.providerId && (
              <p className="mt-3 text-sm text-rose-600">{(reject.error as Error).message}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
