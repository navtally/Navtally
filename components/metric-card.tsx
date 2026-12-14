import type { CSSProperties } from "react";
import type { LucideIcon } from "lucide-react";

type Accent = "mint" | "cyan" | "violet" | "amber";

interface MetricCardProps {
  label: string;
  value: string;
  hint: string;
  badge: string;
  sparkline: number[];
  accent: Accent;
  icon: LucideIcon;
  delay?: number;
}

const THEMES: Record<
  Accent,
  {
    icon: string;
    glow: string;
    topLine: string;
    badge: string;
    spark: string;
  }
> = {
  mint: {
    icon: "border-profitStrong/15 bg-profitStrong/[0.08] text-profit",
    glow: "bg-profitStrong/[0.08]",
    topLine: "via-profitStrong/70",
    badge: "border-profitStrong/15 bg-profitStrong/[0.06] text-profit",
    spark: "text-profitStrong",
  },
  cyan: {
    icon: "border-infoStrong/15 bg-infoStrong/[0.07] text-info",
    glow: "bg-infoStrong/[0.07]",
    topLine: "via-infoStrong/60",
    badge: "border-infoStrong/15 bg-infoStrong/[0.055] text-info",
    spark: "text-infoStrong",
  },
  violet: {
    icon: "border-accentStrong/15 bg-accentStrong/[0.07] text-accent",
    glow: "bg-accentStrong/[0.07]",
    topLine: "via-accentStrong/60",
    badge: "border-accentStrong/15 bg-accentStrong/[0.055] text-accent",
    spark: "text-accentStrong",
  },
  amber: {
    icon: "border-warningStrong/15 bg-warningStrong/[0.07] text-warning",
    glow: "bg-warningStrong/[0.06]",
    topLine: "via-warningStrong/55",
    badge: "border-warningStrong/15 bg-warningStrong/[0.055] text-warning",
    spark: "text-warningStrong",
  },
};

function Sparkline({ data, className }: { data: number[]; className: string }) {
  const width = 94;
  const height = 30;
  const padding = 3;
  const safeData = data.length > 0 ? data : [0];
  const minimum = Math.min(...safeData);
  const maximum = Math.max(...safeData);
  const range = maximum - minimum || 1;

  const points = safeData.map((value, index) => {
    const x =
      safeData.length <= 1 ? width / 2 : (index / (safeData.length - 1)) * width;
    const y =
      height - padding - ((value - minimum) / range) * (height - padding * 2);
    return [x, y] as const;
  });

  const line = points
    .map(
      ([x, y], index) =>
        `${index === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`,
    )
    .join(" ");
  const area = `${line} L${width},${height} L0,${height} Z`;
  const lastPoint = points[points.length - 1];

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      className={`shrink-0 overflow-visible ${className}`}
    >
      <path d={area} fill="currentColor" opacity={0.08} />
      <path
        d={line}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {lastPoint ? (
        <>
          <circle
            cx={lastPoint[0]}
            cy={lastPoint[1]}
            r={3.3}
            fill="currentColor"
            opacity={0.2}
          />
          <circle cx={lastPoint[0]} cy={lastPoint[1]} r={1.6} fill="currentColor" />
        </>
      ) : null}
    </svg>
  );
}

export function MetricCard({
  label,
  value,
  hint,
  badge,
  sparkline,
  accent,
  icon: Icon,
  delay = 0,
}: MetricCardProps) {
  const theme = THEMES[accent];
  const style: CSSProperties = { animationDelay: `${delay}ms` };

  return (
    <article
      style={style}
      className="group relative animate-fade-up overflow-hidden rounded-2xl border border-white/[0.07] bg-panel/80 p-5 shadow-panel backdrop-blur-sm transition-[transform,border-color] duration-300 hover:-translate-y-0.5 hover:border-white/[0.11]"
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent to-transparent ${theme.topLine}`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-14 -top-16 h-32 w-32 rounded-full opacity-70 blur-3xl transition-opacity duration-500 group-hover:opacity-100 ${theme.glow}`}
      />

      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-slate-400">
            {label}
          </p>
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-lg border ${theme.icon}`}
          >
            <Icon className="h-4 w-4" strokeWidth={1.8} />
          </span>
        </div>

        <p className="mt-3 font-mono text-[24px] font-medium leading-none tracking-[-0.055em] text-white sm:text-[26px]">
          {value}
        </p>

        <div className="mt-4 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="metric-hint truncate text-[10px] text-slate-400">{hint}</p>
            <span
              className={`mt-2 inline-flex rounded-md border px-1.5 py-0.5 text-[9px] font-medium ${theme.badge}`}
            >
              {badge}
            </span>
          </div>
          <Sparkline data={sparkline} className={theme.spark} />
        </div>
      </div>
    </article>
  );
}
