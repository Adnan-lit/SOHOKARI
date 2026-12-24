"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { aiApi, type AiChatResponse } from "@/api/ai";
import { DEFAULT_LOCATION } from "@/lib/config";
import { useI18n } from "@/store/i18n";
import { categoryLabel } from "@/lib/category";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { isVerified } from "@/lib/provider-status";

export default function AIChatPage() {
  const { t } = useI18n();
  const [message, setMessage] = useState("");
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [history, setHistory] = useState<
    { role: "user" | "assistant"; text: string; data?: AiChatResponse }[]
  >([]);
  const [loading, setLoading] = useState(false);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    const text = message.trim();
    setMessage("");
    setHistory((h) => [...h, { role: "user", text }]);
    setLoading(true);
    try {
      const res = await aiApi.chat({
        message: text,
        sessionId,
        latitude: DEFAULT_LOCATION.latitude,
        longitude: DEFAULT_LOCATION.longitude,
      });
      setSessionId(res.sessionId);
      setHistory((h) => [
        ...h,
        { role: "assistant", text: res.reply, data: res },
      ]);
    } catch (err) {
      setHistory((h) => [
        ...h,
        {
          role: "assistant",
          text: err instanceof Error ? err.message : "AI request failed",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-6rem)] max-w-3xl flex-col">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("home.aiAssistant")}</h1>
        <button
          type="button"
          onClick={async () => {
            await aiApi.clearHistory().catch(() => {});
            setHistory([]);
            setSessionId(undefined);
          }}
          className="text-sm text-slate-500 hover:underline"
        >
          Clear history
        </button>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        {history.length === 0 && (
          <p className="text-slate-500">
            Describe your problem in Bangla or English — we&apos;ll suggest providers.
          </p>
        )}
        {history.map((m, i) => (
          <div key={i} className={m.role === "user" ? "text-right" : ""}>
            <div
              className={`inline-block max-w-[85%] rounded-2xl px-4 py-2 text-left text-sm ${
                m.role === "user"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-800"
              }`}
            >
              {m.text}
            </div>
            {m.data?.suggestedProviders && m.data.suggestedProviders.length > 0 && (
              <div className="mt-2 space-y-2 text-left">
                {m.data.suggestedProviders.map((p) => (
                  <Link
                    key={p.providerId}
                    href={`/app/providers/${p.providerId}`}
                    className="block rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm hover:bg-emerald-100"
                  >
                    {p.name}
                    {isVerified(p) && (
                      <>
                        {" "}
                        <VerifiedBadge label={t("provider.verified")} />
                      </>
                    )}{" "}
                    · {categoryLabel(p.serviceCategory, t)} · ★ {(p.averageRating ?? 0).toFixed(1)}
                  </Link>
                ))}
              </div>
            )}
          </div>
        ))}
        {loading && <p className="text-slate-400">Thinking…</p>}
      </div>
      <form onSubmit={send} className="mt-3 flex gap-2">
        <input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="e.g. My AC is not cooling…"
          className="flex-1 rounded-xl border border-slate-300 px-4 py-3"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-emerald-500 px-5 py-3 font-semibold text-white disabled:opacity-60"
        >
          Send
        </button>
      </form>
    </div>
  );
}
