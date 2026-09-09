"use client";

import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { paymentsApi } from "@/api/payments";
import { useAuthStore } from "@/store/authStore";
import { useI18n } from "@/store/i18n";

export default function InvoicePage() {
  const { id } = useParams<{ id: string }>();
  const { role } = useAuthStore();
  const { t } = useI18n();
  const qc = useQueryClient();

  const payment = useQuery({
    queryKey: ["payment", id],
    queryFn: () => paymentsApi.getByBooking(id),
    enabled: !!id,
  });

  const confirm = useMutation({
    mutationFn: () => paymentsApi.confirm(payment.data!.paymentId),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["payment", id] }),
  });

  if (payment.isLoading) return <p>{t("common.loading")}</p>;
  if (!payment.data) return <p className="text-slate-500">No payment record found.</p>;

  const p = payment.data;

  return (
    <div className="mx-auto max-w-lg">
      <div id="invoice-print" className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold">{t("payment.title")}</h1>
        <dl className="mt-6 space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-500">Payment ID</dt>
            <dd className="font-mono">{p.paymentId}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Booking</dt>
            <dd>{p.bookingId}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Customer</dt>
            <dd>{p.customerName}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Provider</dt>
            <dd>{p.providerName}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Method</dt>
            <dd>{p.paymentMethod}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Status</dt>
            <dd>{p.paymentStatus}</dd>
          </div>
          <div className="flex justify-between border-t pt-3 text-base font-semibold">
            <dt>Total</dt>
            <dd>৳{p.amount}</dd>
          </div>
        </dl>
      </div>
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-lg bg-slate-900 px-4 py-2 text-white"
        >
          Print invoice
        </button>
        {role === "PROVIDER" && p.paymentStatus === "PENDING" && (
          <button
            type="button"
            onClick={() => confirm.mutate()}
            className="rounded-lg bg-emerald-500 px-4 py-2 text-white"
          >
            Confirm received
          </button>
        )}
      </div>
    </div>
  );
}
