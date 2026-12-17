"use client";

/**
 * "Sahm" (سهم) means both "share" and "arrow": on load a small gold arrow
 * shoots from the bottom corner of the home hero, keeps clear of the headline,
 * and hits the gift box on the front gift card. On impact it bends itself into
 * the gift box outline, then hands over to the real icon with a small pulse.
 * Decorative only (aria-hidden). The card deck pauses while it plays
 * (see the "sahmi-hero-arrow" event in scroll-morph-hero.tsx) so the target
 * never moves mid-flight. Mirrored in Arabic.
 */

import { useEffect, useRef } from "react";

export const HERO_ARROW_EVENT = "sahmi-hero-arrow";

// The lucide "gift" icon, drawn as strokes so the arrow can "form" it.
const GIFT_PATHS = [
  "M4 8h16a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z",
  "M12 8v13",
  "M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7",
  "M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5",
];

const START_DELAY = 400;
const DRAW_MS = 700;

function ease(t: number) {
  // close to cubic-bezier(.3,.1,.25,1): gentle start, soft landing
  return 1 - Math.pow(1 - t, 2.4);
}

function announce(playing: boolean) {
  window.dispatchEvent(new CustomEvent(HERO_ARROW_EVENT, { detail: { playing } }));
}

export function HeroArrow() {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const hero = svg?.parentElement;
    if (!svg || !hero) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let frame = 0;
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));
    let playing = false;
    const stop = () => {
      if (playing) announce(false);
      playing = false;
    };

    const findGift = () => hero.querySelector<SVGSVGElement>("[data-hero-gift]");

    const start = (tries = 0) => {
      if (cancelled) return;
      const gift = findGift();
      const text = hero.querySelector<HTMLElement>("[data-hero-text]");
      const face = gift?.closest<HTMLElement>("[data-hero-face]");
      if (!gift || !text || !face) {
        if (tries < 40) later(() => start(tries + 1), 100);
        return;
      }
      playing = true;
      announce(true); // hold the card deck still until the arrow has landed

      const box = hero.getBoundingClientRect();
      const W = hero.clientWidth;
      const H = hero.clientHeight;
      const rtl = getComputedStyle(hero).direction === "rtl";
      // work in "logical" x (0 = the side the text starts on), mirror back for RTL
      const lx = (r: DOMRect, side: "start" | "end") =>
        rtl ? box.right - (side === "start" ? r.right : r.left) : (side === "start" ? r.left : r.right) - box.left;
      const mx = (x: number) => Math.round(rtl ? W - x : x);

      const t = text.getBoundingClientRect();
      const c = face.getBoundingClientRect();
      const g = gift.getBoundingClientRect();
      const textEnd = lx(t, "end");
      const textBottom = t.bottom - box.top;
      const cTop = c.top - box.top;
      const gx = (lx(g, "start") + lx(g, "end")) / 2;
      const gy = (g.top + g.bottom) / 2 - box.top;
      const phone = W < 700;

      let d: string;
      if (phone) {
        // through the gap between the button and the card, then down into the gift box
        const sx = 6, sy = cTop - 4;
        const peak = textBottom + 10;
        const cy = sy > peak && gy > peak ? peak - Math.sqrt((sy - peak) * (gy - peak)) : Math.min(sy, gy) - 30;
        d = `M${mx(sx)},${Math.round(sy)} Q${mx(W * 0.42)},${Math.round(cy)} ${mx(gx)},${Math.round(gy)}`;
      } else {
        // low under the headline, climb once past it, arc over the card into the gift box
        const sx = 34, sy = H - 26;
        d = `M${mx(sx)},${sy} C${mx(textEnd + 160)},${sy} ${mx(textEnd + 170)},${Math.round(cTop - 190)} ${mx(gx)},${Math.round(gy)}`;
      }

      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const path = svg.querySelector<SVGPathElement>("[data-arrow-path]")!;
      const arrow = svg.querySelector<SVGGElement>("[data-arrow]")!;
      const morph = svg.querySelector<SVGGElement>("[data-morph]")!;
      path.setAttribute("d", d);
      const length = path.getTotalLength();
      const scale = phone ? 0.55 : 1;
      const duration = phone ? 1600 : 2000;
      let began = 0;
      let fadeIn: Animation | undefined;

      const place = (progress: number) => {
        const at = length * progress;
        const p = path.getPointAtLength(at);
        const q = path.getPointAtLength(Math.max(0, at - 1));
        const angle = (Math.atan2(p.y - q.y, p.x - q.x) * 180) / Math.PI;
        arrow.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${angle}) scale(${scale})`);
      };

      const land = () => {
        fadeIn?.cancel(); // a filled animation would otherwise keep the arrow visible
        arrow.style.opacity = "0";
        // measure the real gift box again right now, so the drawing sits exactly on it
        const target = findGift() ?? gift;
        const r = target.getBoundingClientRect();
        const k = r.width / 24;
        morph.setAttribute("transform", `translate(${r.left - box.left} ${r.top - box.top}) scale(${k})`);
        morph.style.opacity = "1";
        target.animate([{ opacity: 0 }, { opacity: 0 }], { duration: DRAW_MS + 100 });
        morph.querySelectorAll("path").forEach(stroke =>
          stroke.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
            duration: DRAW_MS,
            easing: "cubic-bezier(.4,0,.2,1)",
            fill: "forwards",
          }),
        );
        later(() => {
          morph.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" });
          target.animate(
            [
              { transform: "scale(1)", filter: "none" },
              { transform: "scale(1.3)", filter: "drop-shadow(0 0 6px #c9a227)", offset: 0.4 },
              { transform: "scale(1)", filter: "none" },
            ],
            { duration: 500, easing: "cubic-bezier(.3,.7,.3,1)" },
          );
          later(stop, 500);
        }, DRAW_MS + 100);
      };

      const step = (now: number) => {
        if (cancelled) return;
        if (!began) began = now;
        const progress = Math.min(1, (now - began) / duration);
        place(ease(progress));
        if (progress < 1) frame = requestAnimationFrame(step);
        else land();
      };

      place(0);
      fadeIn = arrow.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, fill: "forwards" });
      frame = requestAnimationFrame(step);
    };

    later(() => start(), START_DELAY);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      timers.forEach(id => window.clearTimeout(id));
      stop();
    };
  }, []);

  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
    >
      <path data-arrow-path fill="none" stroke="none" />
      <g data-arrow style={{ opacity: 0 }}>
        <line x1="-46" y1="0" x2="0" y2="0" stroke="#c9a227" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M2,0 L-11,-6 L-8,0 L-11,6 Z" fill="#96751a" />
        <path
          d="M-40,0 L-50,-7 M-44,0 L-54,-7 M-40,0 L-50,7 M-44,0 L-54,7"
          stroke="#c9a227"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
      <g data-morph style={{ opacity: 0 }}>
        {GIFT_PATHS.map(stroke => (
          <path
            key={stroke}
            d={stroke}
            fill="none"
            stroke="#C9A227"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset="1"
          />
        ))}
      </g>
    </svg>
  );
}
