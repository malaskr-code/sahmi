"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import { useStore } from "@/lib/store";
import { ExchangeRateAttribution } from "@/components/ExchangeRateAttribution";

export function Footer() {
  const { t, lang } = useStore();
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", message: "" });

  async function submitContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nameInput = event.currentTarget.elements.namedItem("name") as HTMLInputElement;
    const messageInput = event.currentTarget.elements.namedItem("message") as HTMLTextAreaElement;
    nameInput.setCustomValidity(form.name.trim() ? "" : t.footer.required);
    const trimmedMessage = form.message.trim();
    messageInput.setCustomValidity(
      trimmedMessage.length >= 10 && trimmedMessage.length <= 1000 ? "" : t.footer.messageLength,
    );
    if (!event.currentTarget.reportValidity()) return;

    const normalized = {
      name: form.name.trim(),
      email: form.email.trim(),
      message: trimmedMessage,
    };
    setSending(true);
    setSent(false);
    setError(false);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const honey = (event.currentTarget.elements.namedItem("_honey") as HTMLInputElement).value;
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...normalized, _honey: honey }),
        signal: controller.signal,
      });
      const result = await response.json().catch(() => ({})) as { success?: boolean };
      if (!response.ok || result.success !== true) throw new Error("Contact form failed");
      setForm({ name: "", email: "", message: "" });
      setSent(true);
    } catch {
      setError(true);
    } finally {
      clearTimeout(timeout);
      setSending(false);
    }
  }

  return (
    <footer className="mt-0 border-t border-[var(--line)] bg-[var(--soft)]/60">
      <div className="page-shell">
        <div className="grid gap-8 md:grid-cols-2 md:gap-12">
          <div>
            <div className="font-display text-[1.75rem] font-bold text-[var(--gold-dark)]">
              Sahmi <span className="arabic text-xl">سهمي</span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-6 text-[var(--muted)]">
              {t.footer.about}
            </p>
          <div className="mt-6 text-xs leading-6 text-[var(--muted)]">
            <div className="flex flex-col items-start gap-1">
              <span>{t.footer.copyright}</span>
              <nav aria-label={t.legal.nav} className="legal-footer-links">
                <ul className="flex flex-wrap items-center">
                  {(["terms", "privacy", "refunds"] as const).map((id, i) => (
                    <li key={id} className="flex items-center">
                      {i > 0 && <span aria-hidden="true" className="px-1.5 opacity-60">·</span>}
                      <Link
                        href={`/${id}`}
                        className="inline-flex min-h-8 items-center underline-offset-4 transition-colors hover:text-[var(--gold-dark)] hover:underline focus-visible:text-[var(--gold-dark)] focus-visible:underline"
                      >
                        {t.legal[id]}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              <ExchangeRateAttribution />
            </div>
          </div>
          </div>

          <div className="w-full md:max-w-md md:justify-self-end">
            <p className="mb-3 flex flex-wrap items-center gap-x-2 text-xs font-bold uppercase tracking-[.18em] text-[var(--gold-dark)]">
              {t.footer.contact}
              <span aria-hidden="true">·</span>
              <a href="mailto:sahmiapp@gmail.com" dir="ltr" className="inline-flex items-center gap-1.5 normal-case tracking-normal hover:underline">
                <Mail size={14} aria-hidden="true" />sahmiapp@gmail.com
              </a>
            </p>
            <form onSubmit={submitContact} className="grid grid-cols-2 gap-2.5" dir={lang === "ar" ? "rtl" : "ltr"}>
              <input
                type="text"
                name="name"
                required
                maxLength={120}
                autoComplete="name"
                placeholder={t.footer.name}
                aria-label={t.footer.name}
                value={form.name}
                onChange={event => {
                  event.currentTarget.setCustomValidity("");
                  setForm(current => ({ ...current, name: event.target.value }));
                }}
                className="min-h-10 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold-dark)] focus:outline-none"
              />
              <input
                type="email"
                name="email"
                required
                maxLength={254}
                autoComplete="email"
                dir="ltr"
                placeholder={t.footer.email}
                aria-label={t.footer.email}
                value={form.email}
                onChange={event => {
                  event.currentTarget.setCustomValidity("");
                  setForm(current => ({ ...current, email: event.target.value }));
                }}
                className="min-h-10 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold-dark)] focus:outline-none"
              />
              <textarea
                name="message"
                required
                minLength={10}
                maxLength={1000}
                rows={2}
                placeholder={t.footer.message}
                aria-label={t.footer.message}
                value={form.message}
                onChange={event => {
                  event.currentTarget.setCustomValidity("");
                  setForm(current => ({ ...current, message: event.target.value }));
                }}
                className="col-span-2 w-full resize-y rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold-dark)] focus:outline-none"
              />
              <input
                type="text"
                name="_honey"
                defaultValue=""
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
              />
              <button type="submit" disabled={sending} className="gold-button min-h-10 w-fit min-w-28 justify-center disabled:cursor-wait disabled:opacity-60">
                {sending ? t.footer.sending : t.footer.send}
              </button>
              {sent && <p role="status" className="col-span-2 text-xs text-[var(--green)]">{t.footer.sent}</p>}
              {error && <p role="alert" className="col-span-2 text-xs text-[var(--red)]">{t.footer.sendError}</p>}
            </form>
          </div>
        </div>

      </div>
    </footer>
  );
}
