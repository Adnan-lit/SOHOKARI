"use client";

import { useEffect } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useAuthStore } from "@/store/authStore";
import { useI18n } from "@/store/i18n";

function HydrateAuth({ children }: { children: React.ReactNode }) {
  const hydrate = useAuthStore((s) => s.hydrate);
  const hydrateI18n = useI18n((s) => s.hydrate);
  useEffect(() => {
    void hydrate();
    hydrateI18n();
  }, [hydrate, hydrateI18n]);
  return <>{children}</>;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <HydrateAuth>{children}</HydrateAuth>
    </QueryClientProvider>
  );
}
