"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationsApi } from "@/api/chat";
import { notificationHref } from "@/lib/notification-link";
import { useAuthStore } from "@/store/authStore";
import { useI18n } from "@/store/i18n";

export default function NotificationsPage() {
  const { t } = useI18n();
  const { role } = useAuthStore();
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
        {(list.data ?? []).map((n) => {
          // An alert with somewhere to go opens it; either way, clicking marks it read.
          const href = notificationHref(n, role);
          const markRead = () => {
            if (!n.read) markOne.mutate(n.id);
          };
          const className = `block w-full rounded-2xl border p-4 text-left shadow-sm ${
            n.read ? "border-slate-200 bg-white" : "border-emerald-200 bg-emerald-50"
          }`;
          const content = (
            <>
              <span className="block font-semibold">{n.title}</span>
              <span className="mt-1 block text-sm text-slate-600">{n.body}</span>
              <span className="mt-2 block text-xs text-slate-400">
                {new Date(n.createdAt).toLocaleString()}
              </span>
            </>
          );
          return href ? (
            <Link key={n.id} href={href} onClick={markRead} className={className}>
              {content}
            </Link>
          ) : (
            <button key={n.id} type="button" onClick={markRead} className={className}>
              {content}
            </button>
          );
        })}
      </div>
    </div>
  );
}
