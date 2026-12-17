"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/* Small motion helpers shared across Sahmi. Styles live in app/globals.css under "Motion polish".
   Every effect keeps its state change under prefers-reduced-motion and only drops the movement. */

/* Keeps something rendered for `exitMs` after it is closed so it can play its exit.
   Pass the open value (a boolean or the selected item); render `item` and put
   `data-closing` on the element while `closing` is true. */
export function usePresence<T>(value: T | null | undefined | false, exitMs = 140) {
  const [item, setItem] = useState<T | null>(value ? value as T : null);
  const [closing, setClosing] = useState(false);
  if (value && (item !== value || closing)) { setItem(value as T); setClosing(false); }
  if (!value && item !== null && !closing) setClosing(true);
  useEffect(() => {
    if (!closing) return;
    const id = window.setTimeout(() => { setItem(null); setClosing(false); }, exitMs);
    return () => window.clearTimeout(id);
  }, [closing, exitMs]);
  return { item, closing, mounted: item !== null };
}

/* Pulse to confirm: call `confirm()` after the action succeeds. The button pulses once and
   `confirmed` stays true for `holdMs` so the label can swap to a check. Spread `pulseProps` on the button. */
export function useConfirmPulse(holdMs = 1200) {
  const [confirmed, setConfirmed] = useState(false);
  const [beat, setBeat] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  const confirm = useCallback(() => {
    setConfirmed(true);
    setBeat(value => value + 1);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setConfirmed(false), holdMs);
  }, [holdMs]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // The beat alternates the attribute value so a second success in a row restarts the pulse
  const pulseProps = { "data-confirm-pulse": beat ? (beat % 2 ? "a" : "b") : undefined };
  return { confirmed, confirm, pulseProps };
}

/* Crossfades between the normal label and the confirmed label in the same spot, so the button never changes width */
export function ConfirmSwap({ confirmed, idle, done }: { confirmed: boolean; idle: ReactNode; done: ReactNode }) {
  return (
    <span className="confirm-swap" data-confirmed={confirmed ? "" : undefined}>
      <span className="confirm-swap__idle" aria-hidden={confirmed}>{idle}</span>
      <span className="confirm-swap__done" aria-hidden={!confirmed}>{done}</span>
    </span>
  );
}

/* Stage the focus: the dimmed, softly blurred layer behind a dialog. Clicking it calls onDismiss. */
export function DialogBackdrop({ closing, onDismiss, className = "", children }: {
  closing?: boolean; onDismiss?: () => void; className?: string; children: ReactNode;
}) {
  return (
    <div
      className={`dialog-backdrop ${className}`}
      data-closing={closing ? "" : undefined}
      onMouseDown={event => { if (event.target === event.currentTarget) onDismiss?.(); }}
    >
      {children}
    </div>
  );
}

/* Staggered rows: true for the first moments after the list first shows, so only the first render animates */
export function useIntroStagger(ready: boolean, count: number) {
  const [active, setActive] = useState(true);
  useEffect(() => {
    if (!ready || !active) return;
    const id = window.setTimeout(() => setActive(false), Math.min(count, 12) * 50 + 320);
    return () => window.clearTimeout(id);
  }, [ready, active, count]);
  return active;
}

export function staggerStyle(index: number) {
  return { "--stagger-i": Math.min(index, 11) } as React.CSSProperties;
}
