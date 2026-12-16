/**
 * The "grows" in "A gift that grows": a quiet share-price line that rises
 * across the bottom of the home hero, drawn once on load. Purely decorative
 * (aria-hidden), not real market data, so it carries no figures or labels.
 * Time runs toward the visual side: left to right in English, mirrored in Arabic.
 */

const W = 1200;
const H = 400;
const END_X = 1150;

// A deterministic, price-like series: an upward trend with small dips.
function buildPoints() {
  const points: [number, number][] = [];
  const steps = 46;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const trend = 0.9 - 0.68 * Math.pow(t, 1.35);
    const wobble = 0.028 * Math.sin(i * 1.7) + 0.022 * Math.sin(i * 4.3 + 1) - (i % 7 === 3 ? 0.03 : 0);
    const y = Math.min(0.96, Math.max(0.12, trend + wobble * (0.6 + t)));
    points.push([Math.round(t * END_X), Math.round(y * H)]);
  }
  return points;
}

const POINTS = buildPoints();
const LINE = POINTS.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
const AREA = `${LINE} L${END_X} ${H} L0 ${H} Z`;
const [lastX, lastY] = POINTS[POINTS.length - 1];

export function HeroGrowthChart() {
  return (
    <div aria-hidden="true" className="hero-growth pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[32%] md:h-[58%]">
      <svg className="hero-growth__plot absolute inset-0 h-full w-full" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id="hero-growth-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--gold)" stopOpacity="0.16" />
            <stop offset="1" stopColor="var(--gold)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.5, 0.75].map(f => (
          <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} className="hero-growth__grid" vectorEffect="non-scaling-stroke" />
        ))}
        <path d={AREA} fill="url(#hero-growth-fill)" />
        <path d={LINE} className="hero-growth__line" fill="none" vectorEffect="non-scaling-stroke" />
      </svg>
      <span
        className="hero-growth__dot absolute block"
        style={{ left: `${(lastX / W) * 100}%`, top: `${(lastY / H) * 100}%` }}
      />
    </div>
  );
}
