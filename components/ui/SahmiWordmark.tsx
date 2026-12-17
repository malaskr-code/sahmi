/* The Sahmi wordmark as it appears in the navbar: gold serif "Sahmi" with "سهمي" centred under it.
   "nav" is the navbar size; "sm" is the same mark scaled down for inline loading states */
const SIZES = {
  nav: { latin: "text-[26px]", arabic: "mt-1 text-[12px]" },
  sm: { latin: "text-[20px]", arabic: "mt-0.5 text-[10px]" },
} as const;

export function SahmiWordmark({ size = "nav" }: { size?: keyof typeof SIZES }) {
  const s = SIZES[size];
  return <>
    <span className={`font-display ${s.latin} font-bold tracking-tight text-[var(--gold-dark)]`}>Sahmi</span>
    <span className={`arabic ${s.arabic} block text-center font-semibold text-[var(--ink)]`}>سهمي</span>
  </>;
}
