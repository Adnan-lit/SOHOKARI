"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApi } from "@/api/admin";
import { useI18n } from "@/store/i18n";
import { categoryLabel } from "@/lib/category";

export default function AdminDashboardClient() {
  const { t } = useI18n();
  const qc = useQueryClient();

  const pending = useQuery({
    queryKey: ["admin-pending"],
    queryFn: () => adminApi.getPendingVerifications(),
  });

  const approve = useMutation({
    mutationFn: (id: string) => adminApi.approveVerification(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-pending"] }),
  });

  const reject = useMutation({
    mutationFn: (id: string) => adminApi.rejectVerification(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-pending"] }),
  });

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
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => approve.mutate(p.providerId)}
                  className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => reject.mutate(p.providerId)}
                  className="rounded-lg border border-rose-300 px-4 py-2 text-sm text-rose-600"
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
