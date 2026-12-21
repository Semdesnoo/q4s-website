"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import Turnstile, { TURNSTILE_ENABLED } from "./Turnstile";

/** Footerband: aanmelden voor vacature-alerts en/of de nieuwsbrief. */
export default function NewsletterSignup() {
  const t = useTranslations("footer.signup");
  const locale = useLocale();
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [token, setToken] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget;
    const get = (n: string) => f.elements.namedItem(n) as HTMLInputElement;
    if (!get("alerts").checked && !get("newsletter").checked) {
      get("alerts").setCustomValidity(t("pickOne"));
      get("alerts").reportValidity();
      return;
    }
    if (TURNSTILE_ENABLED && !token) return;
    setStatus("loading");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: get("email").value,
          alerts: get("alerts").checked,
          newsletter: get("newsletter").checked,
          _gotcha: get("_gotcha").value,
          turnstileToken: token,
        }),
      });
      setStatus(res.ok ? "success" : "error");
      if (res.ok) f.reset();
    } catch {
      setStatus("error");
    }
    setToken(null);
    setAttempt((n) => n + 1);
  }

  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-center py-14 md:py-20 border-b border-white/12">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#e8430a]">{t("label")}</p>
        <h2 className="mt-3 text-3xl md:text-5xl font-bold tracking-tight text-white max-w-[16ch] leading-[1.05]">{t("title")}</h2>
        <p className="mt-4 text-base text-white/60 max-w-[44ch]">{t("body")}</p>
      </div>
      {status === "success" ? (
        <p role="status" className="border border-[#e8430a] px-5 py-4 text-white">{t("success")}</p>
      ) : (
        <form onSubmit={onSubmit} noValidate={false}>
          <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] border border-white/25 focus-within:border-[#e8430a] transition-colors">
            <label htmlFor="ft-email" className="sr-only">{t("email")}</label>
            <input
              id="ft-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder={t("placeholder")}
              className="min-w-0 bg-transparent px-4 py-4 text-base text-white placeholder-white/40 outline-none"
            />
            <button
              type="submit"
              disabled={status === "loading"}
              className="bg-[#e8430a] px-6 py-4 font-semibold text-white hover:bg-[#c73508] disabled:opacity-60 transition-colors"
            >
              {status === "loading" ? t("sending") : t("submit")} &rarr;
            </button>
          </div>
          <input name="_gotcha" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
          <div className="mt-4 flex flex-wrap gap-6 text-sm text-white/75">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="alerts" defaultChecked onChange={(e) => e.currentTarget.setCustomValidity("")} className="h-4 w-4 accent-[#e8430a]" />
              {t("alerts")}
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="newsletter" className="h-4 w-4 accent-[#e8430a]" />
              {t("newsletter")}
            </label>
          </div>
          {TURNSTILE_ENABLED && (
            <Turnstile key={attempt} locale={locale} onVerify={setToken} onExpire={() => setToken(null)} className="mt-4" />
          )}
          {status === "error" && <p role="alert" className="mt-3 text-sm text-[#ff8a5c]">{t("error")}</p>}
          <p className="mt-3 text-xs text-white/40">{t("privacy")}</p>
        </form>
      )}
    </div>
  );
}
