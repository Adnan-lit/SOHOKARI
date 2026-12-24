"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { errorMessage } from "@/api/errors";
import { safeNext } from "@/lib/next-path";
import { useAuthStore, roleHome } from "@/store/authStore";
import { useI18n } from "@/store/i18n";

export default function LoginPage() {
  const router = useRouter();
  const { login, loading } = useAuthStore();
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const role = await login({ email, password });
      // "Sign in to book" links here with ?next=/app/providers/<id>; go back there.
      const next = safeNext(new URLSearchParams(window.location.search).get("next"), role);
      router.replace(next ?? roleHome(role));
    } catch (err) {
      setError(errorMessage(err, "Login failed"));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm"
      >
        <h1 className="text-2xl font-bold text-slate-900">{t("auth.loginTitle")}</h1>
        <p className="mt-1 text-slate-500">{t("auth.loginSubtitle")}</p>
        {error && (
          <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">
            {error}
          </p>
        )}
        <label className="mt-6 block text-sm font-medium text-slate-700">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500"
          />
        </label>
        <label className="mt-4 block text-sm font-medium text-slate-700">
          Password
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500"
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full rounded-xl bg-slate-900 py-3 font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {loading ? t("common.loading") : t("auth.login")}
        </button>
        <p className="mt-4 text-center text-sm text-slate-500">
          No account?{" "}
          <Link href="/register/customer" className="text-emerald-600 hover:underline">
            Customer
          </Link>{" "}
          ·{" "}
          <Link href="/register/provider" className="text-emerald-600 hover:underline">
            Provider
          </Link>
        </p>
      </form>
    </div>
  );
}
