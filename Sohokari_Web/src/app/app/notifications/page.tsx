"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationsApi } from "@/api/chat";
import { useI18n } from "@/store/i18n";

export default function NotificationsPage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ["notifications"],
    queryFn: () => notificationsApi.getAll(),
  });

  const markAll = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["notifications"] });
      void qc.invalidateQueries({ queryKey: ["unread"] });
    },
  });

  const markOne = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["notifications"] });
      void qc.invalidateQueries({ queryKey: ["unread"] });
    },
  });

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("notif.title")}</h1>
        <button
          type="button"
          onClick={() => markAll.mutate()}
          className="text-sm text-emerald-600 hover:underline"
        >
          {t("notif.markAllRead")}
        </button>
      </div>
      {list.isLoading && <p>{t("common.loading")}</p>}
      {(list.data?.length ?? 0) === 0 && !list.isLoading && (
        <p className="text-slate-500">{t("notif.empty")}</p>
      )}
      <div className="space-y-2">
        {(list.data ?? []).map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => !n.read && markOne.mutate(n.id)}
            className={`w-full rounded-2xl border p-4 text-left shadow-sm ${
              n.read
                ? "border-slate-200 bg-white"
                : "border-emerald-200 bg-emerald-50"
            }`}
          >
            <p className="font-semibold">{n.title}</p>
            <p className="mt-1 text-sm text-slate-600">{n.body}</p>
            <p className="mt-2 text-xs text-slate-400">
              {new Date(n.createdAt).toLocaleString()}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
