"use client";

import { AuthGuard } from "@/components/layout/AuthGuard";
import { ProviderShell } from "@/components/layout/ProviderShell";

export default function ProviderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard roles={["PROVIDER"]}>
      <ProviderShell>{children}</ProviderShell>
    </AuthGuard>
  );
}
