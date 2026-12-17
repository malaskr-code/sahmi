"use client";

import { useStore } from "@/lib/store";
import { SahmiWordmark } from "./SahmiWordmark";

/* Loading state: the navbar wordmark breathing gently in the middle of the content area.
   It appears after a short delay so fast loads never flash it (styles in globals.css, .logo-pulse) */
export function LogoPulse({ variant = "page", className = "" }: { variant?: "page" | "inline"; className?: string }) {
  const { lang } = useStore();
  const page = variant === "page";
  return (
    <div
      role="status"
      aria-live="polite"
      className={`logo-pulse flex items-center justify-center ${page ? "min-h-[55vh]" : "min-h-40 py-10"} ${className}`}
    >
      <span className="sr-only">{lang === "ar" ? "جارٍ التحميل" : "Loading"}</span>
      <span aria-hidden="true" className="logo-pulse__mark block leading-none">
        <SahmiWordmark size={page ? "nav" : "sm"} />
      </span>
    </div>
  );
}
