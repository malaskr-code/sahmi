"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const ARABIC_SCRIPT = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;

/**
 * A headline that reacts to the mouse like a loupe passing over engraving:
 * the letters nearest the cursor grow a little (scaled from their baseline,
 * so lines never move) and a soft gold light follows the pointer through them.
 *
 * - Latin text is split per letter. Arabic is split per word, never per
 *   letter, so the letters keep joining.
 * - The server renders a plain h1 with the plain text. The split version is
 *   only swapped in after mount on a mouse device without reduced motion;
 *   it carries an sr-only copy of the text and hides the pieces from
 *   assistive tech, so the heading always reads as one phrase.
 */
export function InteractiveHeadline({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const [interactive, setInteractive] = useState(false);
  const byWord = ARABIC_SCRIPT.test(text);
  const words = useMemo(() => text.split(/(\s+)/), [text]);

  // Decide once mounted whether this device gets the effect.
  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setInteractive(finePointer.matches && !reducedMotion.matches);
    sync();
    finePointer.addEventListener("change", sync);
    reducedMotion.addEventListener("change", sync);
    return () => {
      finePointer.removeEventListener("change", sync);
      reducedMotion.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    const element = ref.current;
    if (!element || !interactive) return;
    // Letters: strong, tight falloff. Words: gentler and wider.
    const maxScale = byWord ? 0.12 : 0.18;
    const spread = byWord ? 0.95 : 0.75; // in units of the font size
    let units: { node: HTMLElement; cx: number; cy: number; x: number; y: number }[] = [];
    let frame = 0;
    let target = { x: 0, y: 0 };
    let current = { x: 0, y: 0 };
    let amp = 0; // 0 at rest, 1 while hovered; eased so entry and exit are soft
    let ampTarget = 0;
    let sigma = 50;

    const measure = () => {
      sigma = parseFloat(getComputedStyle(element).fontSize) * spread;
      units = Array.from(element.querySelectorAll<HTMLElement>("[data-unit]")).map(node => ({
        node,
        x: node.offsetLeft,
        y: node.offsetTop,
        cx: node.offsetLeft + node.offsetWidth / 2,
        cy: node.offsetTop + node.offsetHeight / 2,
      }));
    };

    const render = () => {
      const radius = Math.max(0.1, 180 * amp);
      element.style.setProperty("--light-r", `${radius.toFixed(1)}px`);
      for (const unit of units) {
        const dx = current.x - unit.cx;
        const dy = (current.y - unit.cy) * 1.6; // other lines fall off faster
        const falloff = Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));
        unit.node.style.setProperty("--mag", (1 + maxScale * amp * falloff).toFixed(4));
        unit.node.style.setProperty("--gx", `${(current.x - unit.x).toFixed(1)}px`);
        unit.node.style.setProperty("--gy", `${(current.y - unit.y).toFixed(1)}px`);
      }
    };

    const step = () => {
      current = { x: current.x + (target.x - current.x) * 0.16, y: current.y + (target.y - current.y) * 0.16 };
      amp += (ampTarget - amp) * 0.12;
      if (ampTarget === 0 && amp < 0.002) amp = 0;
      render();
      const moving = Math.abs(target.x - current.x) > 0.2 || Math.abs(target.y - current.y) > 0.2 || Math.abs(ampTarget - amp) > 0.002;
      frame = moving ? requestAnimationFrame(step) : 0;
    };
    const kick = () => { if (!frame) frame = requestAnimationFrame(step); };
    const point = (event: PointerEvent) => {
      const box = element.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    };

    const onEnter = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      measure();
      target = point(event);
      if (amp === 0) current = { ...target };
      ampTarget = 1;
      kick();
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      if (ampTarget === 0) onEnter(event);
      target = point(event);
      kick();
    };
    const onLeave = () => { ampTarget = 0; kick(); };

    measure();
    render();
    element.addEventListener("pointerenter", onEnter);
    element.addEventListener("pointermove", onMove);
    element.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", measure);
    void document.fonts?.ready.then(measure);
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener("pointerenter", onEnter);
      element.removeEventListener("pointermove", onMove);
      element.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", measure);
    };
  }, [interactive, byWord, text]);

  if (!interactive) return <h1 ref={ref} className={`interactive-headline ${className}`}>{text}</h1>;

  return (
    <h1 ref={ref} className={`interactive-headline ${className}`} data-interactive="">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, index) => {
          if (/^\s+$/.test(word)) return word;
          if (!word) return null;
          if (byWord) return <span key={index} data-unit="" className="interactive-headline__unit">{word}</span>;
          return (
            <span key={index} className="whitespace-nowrap">
              {Array.from(word).map((letter, letterIndex) => (
                <span key={letterIndex} data-unit="" className="interactive-headline__unit">{letter}</span>
              ))}
            </span>
          );
        })}
      </span>
    </h1>
  );
}
