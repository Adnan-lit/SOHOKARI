"use client";

import { useParams } from "next/navigation";
import { InvoiceView } from "@/components/InvoiceView";

export default function ProviderInvoicePage() {
  const { id } = useParams<{ id: string }>();
  return <InvoiceView bookingId={id} role="PROVIDER" />;
}
