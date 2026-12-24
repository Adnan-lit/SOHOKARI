"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { bookingsApi } from "@/api/bookings";
import { StatusBadge } from "@/components/StatusBadge";
import { useI18n } from "@/store/i18n";
import { categoryLabel } from "@/lib/category";
import { isCompletedLike } from "@/lib/booking-status";
import { bookingReason } from "@/lib/booking-reason";
import { invoiceHref } from "@/lib/invoice";
import { errorMessage } from "@/api/errors";

export default function ProviderBookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useI18n();
  const qc = useQueryClient();
  const [rejectReason, setRejectReason] = useState("");
  // Why the last action failed, e.g. starting a job more than an hour before its booked time.
  const [actionError, setActionError] = useState("");

  const booking = useQuery({
    queryKey: ["booking", id],
    queryFn: () => bookingsApi.getById(id),
    enabled: !!id,
  });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["booking", id] });
    void qc.invalidateQueries({ queryKey: ["provider-bookings"] });
    void qc.invalidateQueries({ queryKey: ["provider-bookings-all"] });
  };

  const handlers = {
    onMutate: () => setActionError(""),
    onSuccess: refresh,
    onError: (e: unknown) => setActionError(errorMessage(e)),
  };
  const accept = useMutation({ mutationFn: () => bookingsApi.accept(id), ...handlers });
  const reject = useMutation({
    mutationFn: () => bookingsApi.reject(id, rejectReason || "Unavailable"),
    ...handlers,
  });
  const start = useMutation({ mutationFn: () => bookingsApi.start(id), ...handlers });
  const complete = useMutation({ mutationFn: () => bookingsApi.complete(id), ...handlers });
  const busy = accept.isPending || reject.isPending || start.isPending || complete.isPending;

  if (booking.isLoading) return <p>{t("common.loading")}</p>;
  if (!booking.data) return <p className="text-rose-600">Not found</p>;
  const b = booking.data;
  const reason = bookingReason(b);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{b.customerName}</h1>
            <p className="text-slate-500">
              {categoryLabel(b.serviceCategory, t)} · {b.scheduledDate} {b.scheduledTime}
            </p>
            <p className="mt-1 text-slate-500">{b.address}</p>
            {b.notes && <p className="mt-2 text-sm">{b.notes}</p>}
            {reason && (
              <p className="mt-2 text-sm text-rose-600">
                {t(reason.kind === "rejected" ? "bookings.reasonRejected" : "bookings.reasonCancelled")}: {reason.text}
              </p>
            )}
          </div>
          <StatusBadge status={b.status} />
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          <Link
            href={`/provider/chat/${b.bookingId}?otherUserId=${b.customerId}`}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white"
          >
            Message customer
          </Link>
          {b.status === "REQUESTED" && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => accept.mutate()}
                className="rounded-lg bg-emerald-500 px-4 py-2 text-sm text-white disabled:opacity-60"
              >
                {t("bookings.accept")}
              </button>
              <input
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Reject reason"
                className="rounded-lg border px-3 py-2 text-sm"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => reject.mutate()}
                className="rounded-lg border border-rose-300 px-4 py-2 text-sm text-rose-600 disabled:opacity-60"
              >
                {t("bookings.reject")}
              </button>
            </>
          )}
          {b.status === "ACCEPTED" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => start.mutate()}
              className="rounded-lg bg-violet-500 px-4 py-2 text-sm text-white disabled:opacity-60"
            >
              {t("bookings.startService")}
            </button>
          )}
          {b.status === "IN_PROGRESS" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => complete.mutate()}
              className="rounded-lg bg-emerald-500 px-4 py-2 text-sm text-white disabled:opacity-60"
            >
              {t("bookings.markComplete")}
            </button>
          )}
          {isCompletedLike(b.status) && (
            <Link
              href={invoiceHref("PROVIDER", id)}
              className="rounded-lg border px-4 py-2 text-sm"
            >
              {t("payment.title")}
            </Link>
          )}
        </div>
        {actionError && (
          <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">
            {actionError}
          </p>
        )}
      </div>
    </div>
  );
}
