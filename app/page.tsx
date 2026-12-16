"use client";

import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  Gift,
  Heart,
  Wallet,
} from "lucide-react";
import { ViewTransition, useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import ScrollMorphHero from "@/components/ui/scroll-morph-hero";
import { InteractiveHeadline } from "@/components/ui/InteractiveHeadline";
import { HeroGrowthChart } from "@/components/ui/HeroGrowthChart";

const stepIcons = [Wallet, Gift, Heart];

export default function HomePage() {
  const { t, lang, dark } = useStore();
  // Phone only: the steps fold behind a toggle under the hero (always open from md up, see .home-steps-panel)
  const [stepsOpen, setStepsOpen] = useState(false);

  useEffect(() => {
    const openFromHash = () => {
      if (window.location.hash === "#how-it-works") setStepsOpen(true);
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, []);

  return (
    // Leaving for the store via "Browse the store" plays the "to-store" view transition (see globals.css)
    <ViewTransition exit={{ "to-store": "to-store", default: "none" }} enter="none" default="none">
    <div>
      <section className="page-shell home-hero">
        <div className="relative grid items-center gap-4 overflow-hidden rounded-[18px] border border-[var(--line)] bg-[var(--paper)] px-7 pb-8 pt-12 shadow-[var(--shadow)] md:min-h-[640px] md:grid-cols-[1fr_.85fr] md:gap-2 md:px-16 md:py-24">
          <HeroGrowthChart />
          <div className="relative z-10 max-w-[630px] fade-up">
            <InteractiveHeadline
              text={t.home.title}
              className="font-display max-w-[620px] text-5xl font-semibold leading-[1.08] tracking-[-.04em] md:text-[72px]"
            />
            <p className="mt-6 max-w-[480px] text-base leading-7 text-[var(--muted)] md:text-lg">
              {t.home.subtitle}
            </p>
            <Link className="gold-button mt-8 md:mt-10" href="/products" transitionTypes={["to-store"]}>
              {t.home.browse}
              <ArrowRight size={17} className="rtl:-scale-x-100" />
            </Link>
          </div>
          <div className="relative z-10 mx-auto mt-2 w-full max-w-[300px] md:mt-0 md:max-w-[480px]">
            <ScrollMorphHero lang={lang} dark={dark} />
          </div>
        </div>
      </section>

      <section id="how-it-works" className="page-shell home-section home-steps" aria-labelledby="how-it-works-title">
        <button
          type="button"
          aria-expanded={stepsOpen}
          aria-controls="how-it-works-steps"
          onClick={() => setStepsOpen(open => !open)}
          className="home-steps-toggle flex min-h-12 w-full items-center justify-between gap-3 rounded-full border border-[var(--line)] bg-[var(--paper)] px-5 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--gold)] hover:bg-[var(--soft)] md:hidden"
        >
          <span>{t.home.howToggle}</span>
          <span className="flex items-center gap-2 font-medium text-[var(--muted)]">
            {t.home.howCount}
            <ChevronDown size={16} aria-hidden="true" className={`shrink-0 transition-transform duration-300 ${stepsOpen ? "rotate-180" : ""}`} />
          </span>
        </button>
        <div id="how-it-works-steps" className="home-steps-panel" data-open={stepsOpen ? "" : undefined}>
        <div className="min-h-0 overflow-hidden">
        <div className="mb-8 hidden max-w-xl md:block">
          <h2 id="how-it-works-title" className="font-display text-3xl font-semibold md:text-4xl">{t.home.howSub}</h2>
        </div>
        <div className="grid gap-4 pt-4 md:grid-cols-3 md:pt-0">
          {t.home.steps.map((step, index) => {
            const Icon = stepIcons[index];
            return (
              <article key={step} className="relative border-t border-[var(--line)] py-6 md:py-8">
                <div className="flex items-center gap-4">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--gold)]/15 text-[var(--gold-dark)]">
                    <Icon size={20} />
                  </span>
                  <span className="font-display text-4xl text-[var(--gold)]">0{index + 1}</span>
                </div>
                <h3 className="mt-5 text-lg font-semibold">{step}</h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-[var(--muted)]">{t.home.stepDesc[index]}</p>
              </article>
            );
          })}
        </div>
        </div>
        </div>
      </section>
    </div>
    </ViewTransition>
  );
}
