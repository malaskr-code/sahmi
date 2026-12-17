"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Gift } from "lucide-react";
import { HERO_ARROW_EVENT } from "@/components/ui/HeroArrow";
import type { Product } from "@/lib/product-types";
import { companyLogoBgFor, companyLogoFor } from "@/lib/company-logos";

type ScrollMorphHeroProps = {
  lang: "en" | "ar";
  dark: boolean;
};

type GiftOccasion = {
  en: string;
  ar: string;
};

type HeroCompany = Pick<Product, "id" | "ticker" | "name" | "nameAr" | "image">;

type StackCard = {
  product: HeroCompany;
  shares: number;
  occasion: GiftOccasion;
  sequence: number;
};

const SHARE_COUNTS = [5, 10, 25, 50, 100];
const OCCASIONS: GiftOccasion[] = [
  { en: "Happy Eid", ar: "عيد مبارك" },
  { en: "Happy Graduation", ar: "مبروك التخرج" },
  { en: "Happy Birthday", ar: "عيد ميلاد سعيد" },
  { en: "Welcome Baby", ar: "مبروك المولود" },
  { en: "Happy Wedding", ar: "مبروك الزواج" },
];
const QR_SQUARES = [0, 1, 2, 4, 5, 7, 8, 10, 12, 13, 15, 17, 18, 20, 21, 23, 24];
const ROTATION_INTERVAL = 4_000;
const FULL_TRANSITION = 600;
const REDUCED_TRANSITION = 250;
const STACK_POSITIONS = [
  { x: 0, y: 0, scale: 1, rotate: 0, opacity: 1 },
  { x: 0, y: 17, scale: 0.95, rotate: 2.5, opacity: 0.68 },
  { x: 0, y: 33, scale: 0.9, rotate: -3.5, opacity: 0.44 },
];

// Static first frame: the hero renders on the server with these and swaps in the live
// list from /api/products once it arrives, so the cards never wait on the database.
const HERO_COMPANIES: HeroCompany[] = [
  ["kfh", "KFH", "Kuwait Finance House", "بيت التمويل الكويتي"],
  ["nbk", "NBK", "National Bank of Kuwait", "بنك الكويت الوطني"],
  ["zain", "ZAIN", "Zain", "زين"],
  ["boubyan", "BOUBYAN", "Boubyan Bank", "بنك بوبيان"],
  ["agility", "MKHZN", "Agility", "أجيليتي"],
  ["gulf-bank", "GBK", "Gulf Bank", "بنك الخليج"],
  ["mabanee", "MABANEE", "Mabanee", "مباني"],
  ["humansoft", "HUMANSOFT", "Humansoft", "هيومن سوفت"],
  ["boursa-kuwait", "BOURSA", "Boursa Kuwait", "بورصة الكويت"],
  ["cbk", "CBK", "Commercial Bank of Kuwait", "البنك التجاري الكويتي"],
  ["warba", "WARBABANK", "Warba Bank", "بنك وربة"],
  ["ooredoo", "OOREDOO", "Ooredoo Kuwait", "أوريدو الكويت"],
].map(([id, ticker, name, nameAr]) => ({ id, ticker, name, nameAr, image: companyLogoFor(ticker) }));

function shuffleCompanies(companies: HeroCompany[]) {
  const shuffled = [...companies];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

// Keeps the cards already on screen (the first `visible` from `index`) in front, so
// swapping in the live list causes no visible jump; the rest are shuffled behind them.
function mergeLiveCompanies(current: HeroCompany[], index: number, live: HeroCompany[], visible: number) {
  const liveById = new Map(live.map(company => [company.id, company]));
  const front: HeroCompany[] = [];
  for (let offset = 0; offset < Math.min(visible, current.length); offset += 1) {
    const match = liveById.get(current[(index + offset) % current.length].id);
    if (match && !front.includes(match)) front.push(match);
  }
  return [...front, ...shuffleCompanies(live.filter(company => !front.includes(company)))];
}

function GiftCardFace({
  card,
  lang,
  dark,
  front = false,
}: {
  card: StackCard;
  lang: "en" | "ar";
  dark: boolean;
  front?: boolean;
}) {
  const isArabic = lang === "ar";
  const companyName = (isArabic ? card.product.nameAr : card.product.name) || card.product.ticker;
  const backgroundColor = dark ? "#1B2A44" : "#FBF8F1";
  const textColor = dark ? "#D8B84A" : "#1B2A44";

  return (
    <div
      dir={isArabic ? "rtl" : "ltr"}
      data-hero-face={front ? "" : undefined}
      className="flex h-full w-full flex-col rounded-2xl border border-[#C9A227] p-4 shadow-[0_18px_44px_rgba(27,42,68,0.22)] md:p-5"
      style={{ backgroundColor, color: textColor }}
    >
      <div className="flex items-start justify-between">
        <div>
          <div className="font-display text-xl font-semibold leading-none">Sahmi</div>
          <div className="mt-1 text-[10px] leading-none">سهمي</div>
        </div>
        <Gift size={18} strokeWidth={1.8} className="text-[#C9A227]" data-hero-gift={front ? "" : undefined} />
      </div>
      <div className="flex min-h-0 flex-1 items-center gap-3 py-2">
        {card.product.image ? (
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg"
            style={{ backgroundColor: companyLogoBgFor(card.product.ticker) }}
          >
            <Image
              src={card.product.image}
              alt=""
              width={44}
              height={44}
              sizes="44px"
              loading="eager"
              unoptimized={!card.product.image.startsWith("/") || card.product.image.endsWith(".svg")}
              className="h-[68%] w-[68%] object-contain"
              draggable={false}
            />
          </span>
        ) : (
          <span className="font-display flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#C9A227]/40 text-[10px] font-bold text-[#C9A227]">
            {card.product.ticker}
          </span>
        )}
        <p className="font-display line-clamp-2 text-xs font-semibold leading-snug md:text-sm">
          {isArabic
            ? `${card.shares} أسهم في ${companyName}`
            : `${card.shares} shares of ${companyName}`}
        </p>
      </div>
      <div className="flex items-end justify-between">
        <span className="font-display text-xs font-semibold text-[#C9A227]">
          {isArabic ? card.occasion.ar : card.occasion.en}
        </span>
        <span
          className="grid h-8 w-8 grid-cols-5 content-center gap-[2px] rounded bg-white p-1"
          aria-label={isArabic ? "رمز QR تجريبي" : "QR placeholder"}
        >
          {Array.from({ length: 25 }, (_, index) => (
            <span
              key={index}
              className={`h-[3px] w-[3px] ${QR_SQUARES.includes(index) ? "bg-[#737373]" : "bg-[#D4D4D4]"}`}
            />
          ))}
        </span>
      </div>
    </div>
  );
}

export default function ScrollMorphHero({ lang, dark }: ScrollMorphHeroProps) {
  const isArabic = lang === "ar";
  const reduceMotion = useReducedMotion() ?? false;
  const containerRef = useRef<HTMLDivElement>(null);
  const rotationRemaining = useRef<number | null>(null);
  const transitionRemaining = useRef<number | null>(null);
  const [deck, setDeck] = useState({ companies: HERO_COMPANIES, index: 0 });
  const { companies, index: currentIndex } = deck;
  const [rotationCount, setRotationCount] = useState(0);
  const [stage, setStage] = useState<"idle" | "transition" | "fade-in">("idle");
  const [isHovered, setIsHovered] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  // The home hero arrow aims at the front card's gift box: hold the deck still while it flies
  const [arrowPlaying, setArrowPlaying] = useState(false);

  useEffect(() => {
    const onArrow = (event: Event) => setArrowPlaying(Boolean((event as CustomEvent<{ playing: boolean }>).detail?.playing));
    window.addEventListener(HERO_ARROW_EVENT, onArrow);
    return () => window.removeEventListener(HERO_ARROW_EVENT, onArrow);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/products", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Products request failed");
        const rows = await response.json() as Product[];
        const live = rows.filter(product => product.type === "share" && product.id && product.ticker);
        if (!live.length) return;
        // 4 = the most cards on screen at once (during a transition).
        setDeck(current => ({ companies: mergeLiveCompanies(current.companies, current.index, live, 4), index: 0 }));
      })
      .catch(() => {
        // Keep the static companies if the live list can't be loaded.
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      setIsVisible(entry.isIntersecting);
    }, { threshold: 0.1 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible || isHovered || arrowPlaying || stage !== "idle") return;

    const duration = rotationRemaining.current ?? ROTATION_INTERVAL;
    const startedAt = performance.now();
    let completed = false;
    const timer = window.setTimeout(() => {
      completed = true;
      rotationRemaining.current = null;
      setStage("transition");
    }, duration);

    return () => {
      window.clearTimeout(timer);
      if (!completed) {
        rotationRemaining.current = Math.max(0, duration - (performance.now() - startedAt));
      }
    };
  }, [arrowPlaying, isHovered, isVisible, stage]);

  useEffect(() => {
    if (stage === "idle" || !isVisible) return;

    const duration = transitionRemaining.current ?? (reduceMotion ? REDUCED_TRANSITION : FULL_TRANSITION);
    const startedAt = performance.now();
    let completed = false;
    const timer = window.setTimeout(() => {
      completed = true;
      transitionRemaining.current = null;

      if (stage === "transition") {
        setDeck(current => ({ ...current, index: (current.index + 1) % current.companies.length }));
        setRotationCount(count => count + 1);
        setStage(reduceMotion ? "fade-in" : "idle");
      } else {
        setStage("idle");
      }
    }, duration);

    return () => {
      window.clearTimeout(timer);
      if (!completed) {
        transitionRemaining.current = Math.max(0, duration - (performance.now() - startedAt));
      }
    };
  }, [isVisible, reduceMotion, stage]);

  const stackCards = useMemo<StackCard[]>(() => {
    const cardCount = stage === "transition" && !reduceMotion ? 4 : 3;
    return Array.from({ length: cardCount }, (_, offset) => {
      const sequence = rotationCount + offset;
      return {
        product: companies[(currentIndex + offset) % companies.length],
        shares: SHARE_COUNTS[sequence % SHARE_COUNTS.length],
        occasion: OCCASIONS[sequence % OCCASIONS.length],
        sequence,
      };
    });
  }, [companies, currentIndex, reduceMotion, rotationCount, stage]);

  const slideDistance = isArabic ? 150 : -150;

  return (
    <div
      ref={containerRef}
      className="relative flex aspect-[6/5] w-full items-center md:aspect-square justify-center overflow-visible"
      dir={isArabic ? "rtl" : "ltr"}
      role="group"
      aria-label={isArabic ? "بطاقات هدايا سهمي" : "Sahmi gift cards"}
    >
      <div
        className="relative aspect-[30/19] w-full max-w-[360px] overflow-visible"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {stackCards.map((card, slot) => {
          const isFront = slot === 0;
          const basePosition = STACK_POSITIONS[Math.min(slot, 2)];
          const target = reduceMotion
            ? { ...basePosition, opacity: stage === "transition" ? 0 : basePosition.opacity }
            : stage === "transition" && slot === 0
              ? { ...basePosition, x: slideDistance, y: -5, rotate: isArabic ? 7 : -7, scale: 0.96, opacity: 0 }
              : stage === "transition"
                ? STACK_POSITIONS[slot - 1] ?? basePosition
                : basePosition;
          const transition = reduceMotion
            ? { duration: REDUCED_TRANSITION / 1000, ease: "easeInOut" as const }
            : { duration: FULL_TRANSITION / 1000, ease: [0.22, 0.7, 0.2, 1] as [number, number, number, number] };
          const frontName = (isArabic ? card.product.nameAr : card.product.name) || card.product.ticker;
          const face = <GiftCardFace card={card} lang={lang} dark={dark} front={isFront && stage === "idle"} />;

          return (
            <motion.div
              key={card.sequence}
              className="absolute inset-0 [perspective:1200px]"
              initial={slot === 3 && stage === "transition" && !reduceMotion
                ? { x: 0, y: 48, scale: 0.82, rotate: 0, opacity: 0 }
                : false}
              animate={target}
              transition={transition}
              style={{ zIndex: 4 - slot, pointerEvents: isFront && stage === "idle" ? "auto" : "none" }}
            >
              {isFront ? (
                <Link
                  href={`/products/${encodeURIComponent(card.product.id)}`}
                  className="block h-full w-full rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227] focus-visible:ring-offset-2"
                  aria-label={`${card.shares} ${isArabic ? "أسهم في" : "shares of"} ${frontName} · ${isArabic ? card.occasion.ar : card.occasion.en}`}
                  tabIndex={stage === "idle" ? 0 : -1}
                >
                  {face}
                </Link>
              ) : (
                <div aria-hidden="true" className="h-full w-full">
                  {face}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
