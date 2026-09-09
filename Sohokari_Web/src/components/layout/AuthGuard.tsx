"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore, roleHome } from "@/store/authStore";
import type { UserRole } from "@/types/models";

export function AuthGuard({
  children,
  roles,
}: {
  children: React.ReactNode;
  roles?: UserRole[];
}) {
  const router = useRouter();
  const { isLoggedIn, role, hydrated } = useAuthStore();

  useEffect(() => {
    if (!hydrated) return;
    if (!isLoggedIn) {
      router.replace("/login");
      return;
    }
    if (roles && role && !roles.includes(role)) {
      router.replace(roleHome(role));
    }
  }, [hydrated, isLoggedIn, role, roles, router]);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-500">
        Loading...
      </div>
    );
  }

  if (!isLoggedIn) return null;
  if (roles && role && !roles.includes(role)) return null;

  return <>{children}</>;
}
