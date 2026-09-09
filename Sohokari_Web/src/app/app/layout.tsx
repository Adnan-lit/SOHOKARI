"use client";

import { AuthGuard } from "@/components/layout/AuthGuard";
import { CustomerShell } from "@/components/layout/CustomerShell";

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard roles={["CUSTOMER"]}>
      <CustomerShell>{children}</CustomerShell>
    </AuthGuard>
  );
}
