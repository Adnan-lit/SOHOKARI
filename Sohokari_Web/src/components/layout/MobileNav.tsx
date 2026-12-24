"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useI18n } from "@/store/i18n";

/**
 * The menu below the md breakpoint, where the sidebar is hidden: a header with a Menu button that opens every
 * link, the language switch and Logout. The first link is the area's home. It closes on navigation and on Escape.
 */
export function MobileNav({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const { name, logout } = useAuthStore();
  const { t, locale, setLocale } = useI18n();
  const panelId = useId();
  const button = useRef<HTMLButtonElement>(null);
  // The page the menu was opened on: going to another page closes it, with no effect needed.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const home = links[0]?.href;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenOn(null);
      button.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="border-b border-slate-200 bg-white md:hidden">
      <div className="flex items-center justify-between px-4 py-3">
        <Link href={home ?? "/"} className="font-semibold text-slate-900">
          {title}
        </Link>
        <button
          ref={button}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpenOn(open ? null : pathname)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700"
        >
          {open ? t("common.closeMenu") : t("common.menu")}
        </button>
      </div>
      <nav id={panelId} hidden={!open} className="border-t border-slate-200 px-3 pb-3">
        {name && <p className="truncate px-3 pt-3 text-sm text-slate-500">{name}</p>}
        <ul className="mt-2 flex flex-col gap-1">
          {links.map((l) => {
            const active = pathname === l.href || (l.href !== home && pathname.startsWith(l.href));
            return (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpenOn(null)}
                  className={`block rounded-lg px-3 py-2 text-sm font-medium ${
                    active ? "bg-emerald-500 text-white" : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {l.label}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-2 flex flex-col gap-1 border-t border-slate-200 pt-2">
          <button
            type="button"
            onClick={() => setLocale(locale === "en" ? "bn" : "en")}
            className="rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
          >
            {locale === "en" ? "বাংলা" : "English"}
          </button>
          <button
            type="button"
            onClick={async () => {
              setOpenOn(null);
              await logout();
              router.replace("/login");
            }}
            className="rounded-lg px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50"
          >
            {t("common.logout")}
          </button>
        </div>
      </nav>
    </header>
  );
}
