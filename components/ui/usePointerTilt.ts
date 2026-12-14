"use client";

import { useEffect, useRef } from "react";

/**
 * Cursor-driven 3D tilt for a single element.
 *
 * It only writes CSS custom properties on the element; the look lives in
 * app/globals.css (`.tilt-surface`, `.tilt-sheen`, `.tilt-pop`):
 *   --tilt-rx / --tilt-ry  rotation in degrees
 *   --tilt-mx / --tilt-my  pointer position in % (for the sheen)
 *   --tilt-px / --tilt-py  pointer position from -1 to 1 (for moving shadows)
 * and toggles `data-tilt-active` while a mouse is over it.
 *
 * Does nothing for touch or pen input, on devices without a fine hover
 * pointer, or when the user prefers reduced motion.
 */
export function usePointerTilt<T extends HTMLElement>({ max = 6, enabled = true }: { max?: number; enabled?: boolean } = {}) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || !enabled) return;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let rect: DOMRect | null = null;

    const allowed = (event: PointerEvent) => event.pointerType === "mouse" && finePointer.matches && !reducedMotion.matches;

    const reset = () => {
      cancelAnimationFrame(frame);
      rect = null;
      element.removeAttribute("data-tilt-active");
      element.style.setProperty("--tilt-rx", "0deg");
      element.style.setProperty("--tilt-ry", "0deg");
      element.style.setProperty("--tilt-px", "0");
      element.style.setProperty("--tilt-py", "0");
    };

    const onEnter = (event: PointerEvent) => {
      if (!allowed(event)) return;
      rect = element.getBoundingClientRect();
      element.setAttribute("data-tilt-active", "");
    };

    const onMove = (event: PointerEvent) => {
      if (!allowed(event)) return;
      if (!rect) onEnter(event);
      const box = rect;
      if (!box) return;
      const x = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
      const y = Math.min(1, Math.max(0, (event.clientY - box.top) / box.height));
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        element.style.setProperty("--tilt-rx", `${((0.5 - y) * 2 * max).toFixed(2)}deg`);
        element.style.setProperty("--tilt-ry", `${((x - 0.5) * 2 * max).toFixed(2)}deg`);
        element.style.setProperty("--tilt-mx", `${(x * 100).toFixed(1)}%`);
        element.style.setProperty("--tilt-my", `${(y * 100).toFixed(1)}%`);
        element.style.setProperty("--tilt-px", ((x - 0.5) * 2).toFixed(3));
        element.style.setProperty("--tilt-py", ((y - 0.5) * 2).toFixed(3));
      });
    };

    // The cached rect goes stale when the page scrolls under a still cursor.
    const onScroll = () => { if (rect) rect = element.getBoundingClientRect(); };

    element.addEventListener("pointerenter", onEnter);
    element.addEventListener("pointermove", onMove);
    element.addEventListener("pointerleave", reset);
    window.addEventListener("scroll", onScroll, { passive: true });
    reducedMotion.addEventListener("change", reset);
    return () => {
      element.removeEventListener("pointerenter", onEnter);
      element.removeEventListener("pointermove", onMove);
      element.removeEventListener("pointerleave", reset);
      window.removeEventListener("scroll", onScroll);
      reducedMotion.removeEventListener("change", reset);
      reset();
    };
  }, [max, enabled]);

  return ref;
}
