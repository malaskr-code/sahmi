"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, X } from "lucide-react";
import { DialogBackdrop, usePresence } from "@/components/ui/motion";
import { AuthRequestError, useAuth } from "@/lib/auth-client";
import { authMessage, validateCredentials } from "@/lib/auth-validation";
import { GUEST_DETAILS_KEY, checkGuestDetails, type GuestFieldErrors } from "@/lib/guest-details";
import { useCommerce } from "./shared";

const inputClass = "w-full rounded-xl border border-[var(--line)] bg-[var(--cream)] px-4 py-3 text-sm outline-none transition focus:border-[var(--gold-dark)] focus:ring-2 focus:ring-[var(--gold)]/20";

/* Buy now for logged-out visitors: asks guest-or-login in a sheet on the same page, then goes to checkout.
   Logged-in visitors (or while the session is still loading) go straight to checkout. */
export function useCheckoutGate() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [href, setHref] = useState<string | null>(null);
  const start = (checkoutHref: string) => {
    if (user || loading) router.push(checkoutHref);
    else setHref(checkoutHref);
  };
  return { start, sheet: <BuyNowSheet href={href} onClose={() => setHref(null)}/> };
}

export function BuyNowSheet({ href, onClose }: { href: string | null; onClose: () => void }) {
  const { item, closing, mounted } = usePresence(href);
  if (!mounted || !item) return null;
  return <SheetBody href={item} closing={closing} onClose={onClose}/>;
}

function SheetBody({ href, closing, onClose }: { href: string; closing: boolean; onClose: () => void }) {
  const { copy, lang } = useCommerce();
  const text = copy.checkout;
  const { login } = useAuth();
  const router = useRouter();
  const panelRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<"guest" | "login">("guest");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [guestErrors, setGuestErrors] = useState<GuestFieldErrors>({});
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => { root.style.overflow = overflow; opener?.focus?.(); };
  }, []);

  useEffect(() => {
    panelRef.current?.querySelector<HTMLInputElement>("input")?.focus();
  }, [tab]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") { event.stopPropagation(); onClose(); return; }
    if (event.key !== "Tab" || !panelRef.current) return;
    const focusable = [...panelRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([disabled])")];
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (tab === "guest") {
      const { details, errors } = checkGuestDetails(name, phone);
      setGuestErrors(errors);
      if (!details) return;
      try { window.sessionStorage.setItem(GUEST_DETAILS_KEY, JSON.stringify(details)); } catch { /* storage blocked: checkout asks again */ }
      setPending(true);
      router.push(href);
      return;
    }
    setLoginError("");
    const invalid = validateCredentials({ email, password }, false);
    if (invalid) { setLoginError(authMessage(invalid, lang)); return; }
    setPending(true);
    try {
      await login({ email: email.trim(), password });
      router.push(href);
      router.refresh();
    } catch (error) {
      setLoginError(authMessage(error instanceof AuthRequestError ? error.code : "serverError", lang));
      setPending(false);
    }
  }

  const tabClass = (active: boolean) => `min-h-11 flex-1 rounded-full px-3 text-sm font-semibold transition ${active ? "bg-[var(--paper)] text-[var(--ink)] shadow-sm" : "text-[var(--muted)] hover:text-[var(--ink)]"}`;
  const nameError = guestErrors.name ? text.guestInvalidName : "";
  const phoneError = guestErrors.phone ? text.guestInvalidPhone : "";

  return <DialogBackdrop closing={closing} onDismiss={onClose}>
    <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="buy-now-title" aria-describedby="buy-now-body" onKeyDown={onKeyDown}
      className="card max-h-[92dvh] w-full max-w-md overflow-y-auto p-6 pb-[max(24px,env(safe-area-inset-bottom))] max-sm:rounded-b-none sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <h2 id="buy-now-title" className="font-display text-2xl font-semibold">{text.sheetTitle}</h2>
        <button type="button" onClick={onClose} aria-label={text.sheetClose} className="-me-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--soft)]"><X size={18}/></button>
      </div>
      <p id="buy-now-body" className="mt-2 text-sm leading-6 text-[var(--muted)]">{text.sheetBody}</p>
      <div role="tablist" aria-label={text.sheetTitle} className="mt-5 flex gap-1 rounded-full bg-[var(--soft)] p-1">
        <button type="button" role="tab" id="buy-now-tab-guest" aria-controls="buy-now-panel" aria-selected={tab === "guest"} onClick={() => setTab("guest")} className={tabClass(tab === "guest")}>{text.sheetGuestTab}</button>
        <button type="button" role="tab" id="buy-now-tab-login" aria-controls="buy-now-panel" aria-selected={tab === "login"} onClick={() => setTab("login")} className={tabClass(tab === "login")}>{text.sheetLoginTab}</button>
      </div>
      <form id="buy-now-panel" role="tabpanel" aria-labelledby={`buy-now-tab-${tab}`} noValidate onSubmit={submit} className="mt-5">
        {tab === "guest" ? <>
          <label htmlFor="sheet-guest-name" className="mb-2 block text-xs font-semibold">{text.guestName}</label>
          <input id="sheet-guest-name" maxLength={80} autoComplete="name" value={name} aria-invalid={Boolean(nameError)} aria-describedby={nameError ? "sheet-guest-name-error" : undefined}
            onChange={event => { setName(event.target.value); setGuestErrors(current => ({ ...current, name: undefined })); }} className={inputClass}/>
          {nameError && <p id="sheet-guest-name-error" className="mt-1.5 text-xs text-[var(--red)]">{nameError}</p>}
          <label htmlFor="sheet-guest-phone" className="mb-2 mt-4 block text-xs font-semibold">{text.guestPhone}</label>
          <input id="sheet-guest-phone" type="tel" inputMode="tel" dir="ltr" maxLength={20} autoComplete="tel" placeholder={text.guestPhonePlaceholder} value={phone} aria-invalid={Boolean(phoneError)} aria-describedby={phoneError ? "sheet-guest-phone-error" : undefined}
            onChange={event => { setPhone(event.target.value); setGuestErrors(current => ({ ...current, phone: undefined })); }} className={inputClass}/>
          {phoneError && <p id="sheet-guest-phone-error" className="mt-1.5 text-xs text-[var(--red)]">{phoneError}</p>}
          <p className="mt-3 text-xs leading-5 text-[var(--muted)]">{text.guestHelp}</p>
        </> : <>
          <label htmlFor="sheet-email" className="mb-2 block text-xs font-semibold">{text.sheetEmail}</label>
          <input id="sheet-email" type="email" dir="ltr" autoComplete="email" value={email} onChange={event => { setEmail(event.target.value); setLoginError(""); }} aria-describedby={loginError ? "sheet-login-error" : undefined} className={inputClass}/>
          <label htmlFor="sheet-password" className="mb-2 mt-4 block text-xs font-semibold">{text.sheetPassword}</label>
          <input id="sheet-password" type="password" dir="ltr" autoComplete="current-password" value={password} onChange={event => { setPassword(event.target.value); setLoginError(""); }} aria-describedby={loginError ? "sheet-login-error" : undefined} className={inputClass}/>
          {loginError && <p id="sheet-login-error" role="alert" className="mt-2 text-xs text-[var(--red)]">{loginError}</p>}
          <Link href={`/signup?next=${encodeURIComponent(href)}`} className="mt-3 inline-block text-xs font-semibold text-[var(--gold-dark)] underline underline-offset-4">{text.sheetCreateAccount}</Link>
        </>}
        <button type="submit" disabled={pending} className="gold-button mt-6 w-full disabled:cursor-wait disabled:opacity-60">{text.sheetBuy}<ArrowRight size={16}/></button>
      </form>
    </div>
  </DialogBackdrop>;
}
