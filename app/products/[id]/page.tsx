"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, Minus, Plus } from "lucide-react";
import { CARD_THEME_IDS, type CardThemeId } from "@/data/cardThemes";
import { CardThemePreview } from "@/components/CardThemePreview";
import { formatKwd, giftPricing } from "@/lib/products";
import { useProducts } from "@/lib/use-products";
import { ProductFeedback } from "@/components/ProductFeedback";
import { MarketStatus } from "@/components/MarketStatus";
import { ConfirmSwap, useConfirmPulse } from "@/components/ui/motion";
import { CompanyLogo } from "@/components/CompanyLogo";
import { useStore } from "@/lib/store";
import { sectorLabel } from "@/data/sectors";
import { formatQuantity } from "@/lib/metal-units";
import { useCheckoutGate } from "@/components/commerce/BuyNowSheet";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const checkoutGate = useCheckoutGate();
  const { product, loading, error, notFound, retry } = useProducts(params.id);
  const { t, lang, gift, setGift } = useStore();
  const [mode, setMode] = useState<"shares" | "budget">("shares");
  const [shares, setShares] = useState(10);
  const [custom, setCustom] = useState("");
  const [budget, setBudget] = useState("");
  const [theme, setTheme] = useState<CardThemeId>("general");
  const [added, setAdded] = useState(false);
  const { confirmed: addConfirmed, confirm: confirmAdd, pulseProps: addPulse } = useConfirmPulse();
  const [addError, setAddError] = useState("");
  const inlineActionsRef = useRef<HTMLDivElement>(null);
  const [inlineActionsVisible, setInlineActionsVisible] = useState(false);
  const isMetal = product?.type === "metal";
  const unitLabel = isMetal ? (lang === "ar" ? "غرامات" : "Grams") : t.product.shares;
  const step = isMetal ? 0.001 : 1;
  const presets = isMetal ? product?.ticker === "XAG" ? [10, 50, 100] : [1, 5, 10] : [10, 50, 100];

  useEffect(() => {
    if (product) setShares(product.type === "metal" && product.ticker !== "XAG" ? 1 : 10);
  }, [product?.id]);

  useEffect(() => {
    const savedItem = gift?.items.find(item => item.product.id === product?.id);
    if (gift && savedItem) {
      setTheme(gift.theme);
      setShares(savedItem.shares);
    } else {
      setTheme(gift?.theme ?? "general");
    }
  }, [gift, product?.id]);

  useEffect(() => {
    const element = inlineActionsRef.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setInlineActionsVisible(entry.isIntersecting), { rootMargin: "-130px 0px 0px 0px" }); // ignore the area under the sticky phone header
    observer.observe(element);
    return () => observer.disconnect();
  }, [product?.id]);

  const count =
    mode === "shares"
      ? custom
        ? isMetal ? Math.max(0, Math.floor((Number(custom) || 0) * 1000) / 1000) : Math.max(0, Math.floor(Number(custom) || 0))
        : shares
      : product
        ? isMetal
          ? Math.max(0, Math.floor(((Number(budget) || 0) / product.price) * 1000) / 1000)
          : Math.max(0, Math.floor((Number(budget) || 0) / product.price))
        : 0;
  const { subtotal, fee, total } = giftPricing(product && count > 0 ? [{ price: product.price, quantity: count }] : []);
  // A preset is selected from the start, so Buy is active unless the amount is empty or zero.
  const hasPickedAmount = count > 0;
  const name = product ? (lang === "ar" ? product.nameAr : product.name) : "";
  const currency = (amount: number) => formatKwd(amount, lang);

  const add = () => {
    if (!product || count <= 0 || !hasPickedAmount) return;
    const items = gift?.items ?? [];
    const existing = items.some(item => item.product.id === product.id);
    if (!existing && items.length >= 5) {
      setAddError(t.cart.maxCompanies);
      return;
    }
    setAddError("");
    setGift({
      items: existing
        ? items.map(item => item.product.id === product.id ? { ...item, product, shares: count } : item)
        : [...items, { product, shares: count }],
      theme,
    });
    setAdded(true);
    confirmAdd();
  };

  const buyNow = () => {
    if (!product || count <= 0 || !hasPickedAmount) return;
    const params = new URLSearchParams({ buyNow: product.id, shares: String(count), theme });
    checkoutGate.start(`/checkout?${params.toString()}`);
  };

  if (loading || error || !product) {
    return (
      <div className="page-shell min-h-[55vh] pt-16">
        <Link href="/products" className="outline-button">
          <ArrowLeft size={16} />
          {t.product.back}
        </Link>
        <ProductFeedback loading={loading} error={error} notFound={notFound} retry={retry} />
      </div>
    );
  }

  return (
    <div className="page-shell min-h-[60vh] pt-8 pb-16 md:pt-12 md:pb-24">
      <Link href="/products" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--muted)] hover:text-[var(--gold-dark)]">
        <ArrowLeft size={16} />
        {t.product.back}
      </Link>
      <div className="mt-6 grid gap-7 lg:grid-cols-[1fr_420px]">
        <div className="card h-fit overflow-hidden p-7 md:p-10">
          <CompanyLogo src={product.image} name={name} logoBg={product.logoBg} className="h-16 w-16 rounded-xl"/>
          <p className="mt-8 text-xs font-bold uppercase tracking-[.16em] text-[var(--gold-dark)]">
            {sectorLabel(product.sectorKey, lang)}
          </p>
          <h1 className="font-display mt-3 max-w-xl text-4xl font-semibold leading-tight md:text-5xl">{name}</h1>
          <p className="mt-4 max-w-xl leading-7 text-[var(--muted)]">
            {lang === "ar" ? product.descriptionAr : product.description}
          </p>
          <div className="mt-8 flex flex-wrap items-end gap-x-8 gap-y-4 border-t border-[var(--line)] pt-6">
            <div>
              <p className="text-xs text-[var(--muted)]">{isMetal ? lang === "ar" ? "السعر لكل غرام" : "Price per gram" : t.common.samplePrice}</p>
              <p className="mt-1 text-2xl font-bold">{currency(product.price)}{isMetal && <span dir="ltr" className="ms-1 text-sm font-medium text-[var(--muted)]">{lang === "ar" ? "/ غ" : "/ g"}</span>}</p>
            </div>
            {!isMetal && <p className={`text-sm font-semibold ${product.change >= 0 ? "text-[var(--green)]" : "text-[var(--red)]"}`}>
              {product.change >= 0 ? "+" : ""}{product.change.toFixed(2)}% <span className="text-[var(--muted)]">{t.common.change}</span>
            </p>}
          </div>
          <MarketStatus products={[product]} />
        </div>

        <aside id="gift-builder" className="card h-fit p-6 md:p-7">
          <h2 className="font-display text-2xl font-semibold">{t.product.calculator}</h2>
          <div className="mt-5 grid grid-cols-2 rounded-full bg-[var(--soft)] p-1">
            <button
              onClick={() => setMode("shares")}
              className={`rounded-full px-3 py-2 text-sm font-semibold transition ${mode === "shares" ? "bg-[var(--paper)] shadow-sm" : ""}`}
            >
              {isMetal ? lang === "ar" ? "حسب الغرامات" : "By grams" : t.product.byShares}
            </button>
            <button
              onClick={() => setMode("budget")}
              className={`rounded-full px-3 py-2 text-sm font-semibold transition ${mode === "budget" ? "bg-[var(--paper)] shadow-sm" : ""}`}
            >
              {t.product.byBudget}
            </button>
          </div>

          {mode === "shares" ? (
            <div className="mt-5">
               <label className="text-sm font-semibold">{isMetal ? unitLabel : t.product.quantity}</label>
              <div className="mt-3 flex gap-2">
                 {presets.map((quantity) => (
                  <button
                    key={quantity}
                    onClick={() => {
                      setShares(quantity);
                      setCustom("");
                    }}
                    className={`flex-1 rounded-full border px-2 py-2.5 text-sm font-semibold ${
                      shares === quantity && !custom ? "border-[var(--gold)] bg-[var(--gold)]/15" : "border-[var(--line)]"
                    }`}
                  >
                     {isMetal ? `${quantity} g` : quantity}
                  </button>
                ))}
              </div>
               <label htmlFor="custom-shares" className="mt-4 block text-xs text-[var(--muted)]">
                 {isMetal ? lang === "ar" ? "كمية مخصصة (حتى 3 منازل عشرية)" : "Custom amount (up to 3 decimals)" : t.product.custom}
              </label>
              <div className="mt-2 flex items-center rounded-lg border border-[var(--line)] px-3">
                <button
                  aria-label={t.common.decrease}
                  className="-mx-3 flex h-11 w-11 shrink-0 items-center justify-center"
                  onClick={() => {
                    setCustom("");
                     if (isMetal) {
                       const value = Number(custom || shares);
                       setCustom(String(Math.max(0.001, Math.round((value - step) * 1000) / 1000)));
                     } else setShares((value) => Math.max(1, value - 1));
                  }}
                >
                  <Minus size={15} />
                </button>
                <input
                  id="custom-shares"
                  type="number"
                  inputMode={isMetal ? "decimal" : "numeric"}
                  min={step}
                  step={step}
                  value={custom || shares}
                  onChange={(event) => {
                    setCustom(event.target.value);
                    if (!event.target.value) setShares(10);
                  }}
                  className="w-full bg-transparent p-3 text-center outline-none"
                />
                <button
                  aria-label={t.common.increase}
                  className="-mx-3 flex h-11 w-11 shrink-0 items-center justify-center"
                  onClick={() => {
                    setCustom("");
                     if (isMetal) {
                       const value = Number(custom || shares);
                       setCustom(String(Math.round((value + step) * 1000) / 1000));
                     } else setShares((value) => value + 1);
                  }}
                >
                  <Plus size={15} />
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5">
              <label htmlFor="gift-budget" className="text-sm font-semibold">{t.product.budget}</label>
              <div className="mt-2 flex items-center rounded-lg border border-[var(--line)] px-3">
                <input
                  id="gift-budget"
                  type="number"
                  min="0"
                  step="0.001"
                  value={budget}
                  onChange={(event) => setBudget(event.target.value)}
                  placeholder="0.000"
                  className="w-full bg-transparent p-3 outline-none"
                />
                <span className="text-xs text-[var(--muted)]">{t.common.kwd}</span>
              </div>
              <p className="mt-2 text-xs text-[var(--muted)]">
                 {unitLabel}: <strong className="text-[var(--ink)]">{formatQuantity(count, isMetal ? "metal" : "share", lang)}</strong>
              </p>
            </div>
          )}

          {hasPickedAmount && (
            <fieldset className="mt-6 border-t border-[var(--line)] pt-5">
              <legend className="mb-3 text-sm font-semibold">{t.product.themeTitle}</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                {CARD_THEME_IDS.map((themeId) => (
                  <button
                    key={themeId}
                    type="button"
                    aria-pressed={theme === themeId}
                    onClick={() => setTheme(themeId)}
                    className={`rounded-xl border p-2 text-start transition hover:-translate-y-0.5 ${
                      theme === themeId
                        ? "border-[var(--gold)] bg-[var(--gold)]/10 ring-1 ring-[var(--gold)]"
                        : "border-[var(--line)] hover:border-[var(--gold)]/60"
                    }`}
                  >
                    <CardThemePreview theme={themeId} />
                    <span className="mt-2 flex items-center justify-between gap-1 text-xs font-semibold">
                      {t.product.themeNames[themeId]}
                      {theme === themeId && <Check size={14} className="shrink-0 text-[var(--gold-dark)]" />}
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div className="mt-6 space-y-3 border-t border-[var(--line)] pt-5 text-sm">
            <div className="flex justify-between"><span className="text-[var(--muted)]">{unitLabel}</span><span>{formatQuantity(count, isMetal ? "metal" : "share", lang)}</span></div>
            <div className="flex justify-between"><span className="text-[var(--muted)]">{t.product.subtotal}</span><span>{currency(subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-[var(--muted)]">{t.product.fee}</span><span>{currency(fee)}</span></div>
            <div className="flex justify-between border-t border-[var(--line)] pt-3 text-base font-bold">
              <span>{t.product.total}</span><span>{currency(total)}</span>
            </div>
          </div>
          {count <= 0 && (custom !== "" || budget !== "") && (
            <p role="alert" className="mt-3 text-xs font-medium text-[var(--red)]">{t.product.outOfRange}</p>
          )}
          <p className="mt-3 text-xs leading-5 text-[var(--muted)]">{t.product.feeNote}</p>
          {addError && <p className="mt-4 text-sm text-[var(--red)]" role="alert">{addError}</p>}
          {added && <p className="mt-4 text-sm text-[var(--green)]" role="status">{t.product.added}</p>}
          {!hasPickedAmount && custom === "" && budget === "" && <p className="mt-4 text-sm font-semibold text-[var(--gold-dark)]" role="status">{t.product.pickFirst}</p>}
          <div ref={inlineActionsRef} className="mt-5 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={count <= 0 || !hasPickedAmount}
              onClick={add}
              {...addPulse}
              className="outline-button w-full disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ConfirmSwap confirmed={addConfirmed} idle={t.product.add} done={<><Check size={16}/>{t.product.addedShort}</>}/>
            </button>
            <button
              type="button"
              disabled={count <= 0 || !hasPickedAmount}
              onClick={buyNow}
              className="gold-button w-full disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t.product.buyNow}
            </button>
          </div>
        </aside>
      </div>
      <style>{"@media (max-width: 767px) { body { padding-bottom: calc(80px + env(safe-area-inset-bottom)); } }"}</style>
      <div
        aria-hidden={inlineActionsVisible}
        inert={inlineActionsVisible}
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-[var(--line)] bg-[var(--paper)] pt-3 pb-[max(12px,env(safe-area-inset-bottom))] pl-[max(18px,env(safe-area-inset-left))] pr-[max(18px,env(safe-area-inset-right))] transition-transform duration-200 md:hidden ${inlineActionsVisible ? "translate-y-full" : "shadow-[0_-8px_24px_rgba(0,0,0,0.08)]"}`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            {hasPickedAmount ? <>
              <p className="text-[11px] font-semibold text-[var(--muted)]">{t.product.total}</p>
              <p className="truncate text-lg font-bold">{currency(total)}</p>
            </> : <p className="text-sm font-semibold leading-5 text-[var(--gold-dark)]">{t.product.pickFirst}</p>}
          </div>
          <button
            type="button"
            disabled={count <= 0 || !hasPickedAmount}
            onClick={buyNow}
            className="gold-button shrink-0 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t.product.buyNow}
          </button>
        </div>
      </div>
      {checkoutGate.sheet}
    </div>
  );
}
