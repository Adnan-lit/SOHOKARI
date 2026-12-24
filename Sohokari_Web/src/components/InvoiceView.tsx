"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { paymentsApi } from "@/api/payments";
import { noPaymentMessageKey } from "@/lib/invoice";
import { useI18n } from "@/store/i18n";
import type { UserRole } from "@/types/models";

/** A booking's payment as an invoice. The provider confirms a pending payment here. */
export function InvoiceView({ bookingId, role }: { bookingId: string; role: UserRole }) {
  const { t } = useI18n();
  const qc = useQueryClient();

  const payment = useQuery({
    queryKey: ["payment", bookingId],
    queryFn: () => paymentsApi.getByBooking(bookingId),
    enabled: !!bookingId,
    retry: false,
  });

  const confirm = useMutation({
    mutationFn: (paymentId: string) => paymentsApi.confirm(paymentId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["payment", bookingId] });
      void qc.invalidateQueries({ queryKey: ["earnings"] });
    },
  });

  if (payment.isLoading) return <p>{t("common.loading")}</p>;
  if (payment.isError) return <p className="text-rose-600">{(payment.error as Error).message}</p>;
  if (!payment.data) return <p className="text-slate-500">{t(noPaymentMessageKey(role))}</p>;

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
          {t("invoice.print")}
        </button>
        {role === "PROVIDER" && p.paymentStatus === "PENDING" && (
          <button
            type="button"
            disabled={confirm.isPending}
            onClick={() => confirm.mutate(p.paymentId)}
            className="rounded-lg bg-emerald-500 px-4 py-2 text-white disabled:opacity-60"
          >
            {t("invoice.confirmReceived")}
          </button>
        )}
      </div>
      {confirm.isError && <p className="mt-3 text-sm text-rose-600">{(confirm.error as Error).message}</p>}
    </div>
  );
}
