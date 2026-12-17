import { useId } from "react";

function getRingPalette(score: number) {
  if (score >= 80) {
    return {
      from: "#10b981",
      to: "#34d399",
      text: "text-emerald-400",
      glow: "rgba(52, 211, 153, 0.28)",
      tier: "Excellent",
    };
  }
  if (score >= 60) {
    return {
      from: "#f59e0b",
      to: "#fbbf24",
      text: "text-amber-400",
      glow: "rgba(251, 191, 36, 0.25)",
      tier: "Moderate",
    };
  }
  if (score >= 40) {
    return {
      from: "#f97316",
      to: "#fb923c",
      text: "text-orange-400",
      glow: "rgba(251, 146, 60, 0.25)",
      tier: "Fair",
    };
  }
  return {
    from: "#ef4444",
    to: "#fb7185",
    text: "text-red-400",
    glow: "rgba(248, 113, 113, 0.28)",
    tier: "Needs Fix",
  };
}

export function ScoreRing({
  score,
  size = 116,
  label = "ATS",
  showCenter = true,
  strokeWidth = 9,
}: {
  score: number;
  size?: number;
  label?: string;
  showCenter?: boolean;
  strokeWidth?: number;
}) {
  const gradId = useId().replace(/:/g, "");
  const clamped = Math.max(0, Math.min(100, Math.round(score || 0)));
  const r = 40;
  const c = 2 * Math.PI * r;
  const palette = getRingPalette(clamped);

  const numClass =
    size >= 120
      ? "text-3xl"
      : size >= 96
      ? "text-2xl"
      : size >= 76
      ? "text-lg"
      : "text-sm";

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        className="-rotate-90"
        style={{ filter: `drop-shadow(0 0 10px ${palette.glow})` }}
      >
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={`url(#ring-${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (clamped / 100) * c}
          className="transition-all duration-700"
        />
        <defs>
          <linearGradient
            id={`ring-${gradId}`}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="0%"
          >
            <stop offset="0%" stopColor={palette.from} />
            <stop offset="100%" stopColor={palette.to} />
          </linearGradient>
        </defs>
      </svg>

      {showCenter && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none leading-tight">
          <span className={`font-black ${numClass} ${palette.text}`}>
            {clamped}
          </span>
          {label && (
            <span className="text-[10px] uppercase tracking-wider text-white/40 mt-0.5">
              {label}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
