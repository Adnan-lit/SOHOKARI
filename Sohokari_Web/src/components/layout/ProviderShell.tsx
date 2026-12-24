"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useI18n } from "@/store/i18n";
import { MobileNav } from "./MobileNav";

const links = [
  { href: "/provider", label: "Dashboard" },
  { href: "/provider/bookings", label: "Bookings" },
  { href: "/provider/chat", label: "Chat" },
  { href: "/provider/earnings", label: "Earnings" },
  { href: "/provider/activity", label: "Activity" },
  { href: "/provider/verification", label: "Verification" },
  { href: "/provider/profile", label: "Profile" },
];

export function ProviderShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { name, logout } = useAuthStore();
  const { t, locale, setLocale } = useI18n();

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-slate-900 text-white md:flex md:flex-col">
        <div className="border-b border-slate-700 px-5 py-5">
          <Link href="/provider" className="text-xl font-bold">
            {t("provider.dashboard")}
          </Link>
          <p className="mt-1 truncate text-sm text-slate-400">{name}</p>
        </div>
        <nav className="flex flex-1 flex-col gap-1 p-3">
          {links.map((l) => {
            const active =
              pathname === l.href ||
              (l.href !== "/provider" && pathname.startsWith(l.href));
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-emerald-500 text-white"
                    : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-2 border-t border-slate-700 p-3">
          <button
            type="button"
            onClick={() => setLocale(locale === "en" ? "bn" : "en")}
            className="w-full rounded-lg px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-800"
          >
            {locale === "en" ? "বাংলা" : "English"}
          </button>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.replace("/login");
            }}
            className="w-full rounded-lg px-3 py-2 text-left text-sm text-rose-300 hover:bg-slate-800"
          >
            {t("common.logout")}
          </button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileNav title={t("provider.dashboard")} links={links} />
        <main className="flex-1 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
