"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { bookingsApi } from "@/api/bookings";
import { reviewsApi } from "@/api/reviews";
import { paymentsApi, type PaymentMethod } from "@/api/payments";
import { providersApi } from "@/api/providers";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuthStore } from "@/store/authStore";
import { useI18n } from "@/store/i18n";
import { categoryLabel } from "@/lib/category";
import { isCompletedLike } from "@/lib/booking-status";
import { bookingReason } from "@/lib/booking-reason";
import { invoiceHref } from "@/lib/invoice";
import { PAYMENT_METHOD_LABELS, paymentDefaults } from "@/lib/payment-form";

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { role } = useAuthStore();
  const { t } = useI18n();
  const router = useRouter();
  const qc = useQueryClient();
  const [reviewText, setReviewText] = useState("");
  const [rating, setRating] = useState(5);
  // Null until the customer changes them; until then the provider's rate and first method are shown.
  const [amount, setAmount] = useState<string | null>(null);
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  const booking = useQuery({
    queryKey: ["booking", id],
    queryFn: () => bookingsApi.getById(id),
    enabled: !!id,
  });

  const reviewExists = useQuery({
    queryKey: ["review-exists", id],
    queryFn: () => reviewsApi.checkExists(id),
    enabled: !!id && booking.data?.status === "COMPLETED",
  });

  const payment = useQuery({
    queryKey: ["payment", id],
    queryFn: () => paymentsApi.getByBooking(id),
    enabled: !!id,
    retry: false,
  });

  const providerId = booking.data?.providerId;
  const provider = useQuery({
    queryKey: ["provider", providerId],
    queryFn: () => providersApi.getById(providerId!),
    enabled: role === "CUSTOMER" && !!providerId && isCompletedLike(booking.data?.status),
  });
  const defaults = paymentDefaults(provider.data);
  const shownAmount = amount ?? defaults.amount;
  const shownMethod = method && defaults.methods.includes(method) ? method : defaults.methods[0];

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["booking", id] });
    void qc.invalidateQueries({ queryKey: ["my-bookings"] });
  };

  const cancel = useMutation({
    mutationFn: () => bookingsApi.cancel(id, cancelReason.trim()),
    onSuccess: () => {
      setConfirmingCancel(false);
      refresh();
    },
  });

  const createReview = useMutation({
    mutationFn: () =>
      reviewsApi.create({
        bookingId: id,
        serviceQuality: rating,
        communication: rating,
        timeliness: rating,
        professionalBehavior: rating,
        overallSatisfaction: rating,
        reviewText: reviewText || undefined,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["review-exists", id] });
      refresh();
    },
  });

  const createPayment = useMutation({
    mutationFn: () =>
      paymentsApi.create({
        bookingId: id,
        amount: Number(shownAmount),
        paymentMethod: shownMethod,
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["payment", id] }),
  });

  if (booking.isLoading) return <p>{t("common.loading")}</p>;
  if (!booking.data) return <p className="text-rose-600">Booking not found</p>;

  const b = booking.data;
  const done = isCompletedLike(b.status);
  const reason = bookingReason(b);
  const canCancel = ["REQUESTED", "ACCEPTED"].includes(b.status) && role === "CUSTOMER";
  const chatHref =
    role === "CUSTOMER"
      ? `/app/chat/${b.bookingId}`
      : `/provider/chat/${b.bookingId}`;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">
              {role === "CUSTOMER" ? b.providerName : b.customerName}
            </h1>
            <p className="mt-1 text-slate-500">
              {categoryLabel(b.serviceCategory, t)} · {b.scheduledDate} {b.scheduledTime}
            </p>
            <p className="mt-1 text-slate-500">{b.address}</p>
            {b.notes && <p className="mt-2 text-sm text-slate-600">{b.notes}</p>}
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
            href={chatHref}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
          >
            Open chat
          </Link>
          {canCancel && !confirmingCancel && (
            <button
              type="button"
              onClick={() => setConfirmingCancel(true)}
              className="rounded-lg border border-rose-300 px-4 py-2 text-sm text-rose-600"
            >
              {t("bookings.cancelBooking")}
            </button>
          )}
          {done && (
            <Link
              href={invoiceHref(role, id)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
            >
              {t("payment.title")}
            </Link>
          )}
        </div>
        {canCancel && confirmingCancel && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4">
            <p className="text-sm font-medium text-rose-700">{t("bookings.cancelQuestion")}</p>
            <input
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder={t("bookings.cancelReasonPlaceholder")}
              aria-label={t("bookings.cancelReasonPlaceholder")}
              maxLength={300}
              className="mt-2 w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={cancel.isPending}
                onClick={() => cancel.mutate()}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm text-white disabled:opacity-60"
              >
                {t("bookings.confirmCancel")}
              </button>
              <button
                type="button"
                onClick={() => setConfirmingCancel(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm"
              >
                {t("bookings.keepBooking")}
              </button>
            </div>
          </div>
        )}
      </div>

      {b.status === "COMPLETED" && !reviewExists.data && role === "CUSTOMER" && (
        <form
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createReview.mutate();
          }}
        >
          <h2 className="font-semibold">{t("bookings.leaveReview")}</h2>
          <label className="mt-3 block text-sm">
            Rating (1-5)
            <input
              type="number"
              min={1}
              max={5}
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border px-3 py-2"
            />
          </label>
          <textarea
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            placeholder="Write a review"
            className="mt-3 w-full rounded-lg border px-3 py-2"
            rows={3}
          />
          <button
            type="submit"
            disabled={createReview.isPending}
            className="mt-3 rounded-lg bg-emerald-500 px-4 py-2 text-white disabled:opacity-60"
          >
            Submit review
          </button>
          {createReview.isError && (
            <p className="mt-3 text-sm text-rose-600">{(createReview.error as Error).message}</p>
          )}
        </form>
      )}

      {/* Paying doesn't depend on reviewing first: a reviewed job can still be paid for. */}
      {done && payment.isFetched && !payment.data && role === "CUSTOMER" && (
        <form
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          onSubmit={(e) => {
            e.preventDefault();
            createPayment.mutate();
          }}
        >
          <h2 className="font-semibold">Create payment</h2>
          <input
            type="number"
            min={1}
            step="any"
            required
            value={shownAmount}
            onChange={(e) => setAmount(e.target.value)}
            className="mt-3 w-full rounded-lg border px-3 py-2"
          />
          <select
            value={shownMethod}
            onChange={(e) => setMethod(e.target.value as PaymentMethod)}
            className="mt-3 w-full rounded-lg border px-3 py-2"
          >
            {defaults.methods.map((m) => (
              <option key={m} value={m}>
                {PAYMENT_METHOD_LABELS[m]}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={createPayment.isPending}
            className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-white disabled:opacity-60"
          >
            Create payment
          </button>
          {createPayment.isError && (
            <p className="mt-3 text-sm text-rose-600">{(createPayment.error as Error).message}</p>
          )}
        </form>
      )}

      {cancel.isError && (
        <p className="text-rose-600">{(cancel.error as Error).message}</p>
      )}
      <button
        type="button"
        onClick={() => router.back()}
        className="text-sm text-slate-500 hover:underline"
      >
        Back
      </button>
    </div>
  );
}
