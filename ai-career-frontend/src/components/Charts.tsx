import { useState } from "react";

export interface ChartSegment {
  label: string;
  value: number;
  color: string;
}

export function DonutChart({
  segments,
  centerValue,
  centerSubLabel,
  centerColorClass = "text-white",
  size = 168,
}: {
  segments: ChartSegment[];
  centerValue: string | number;
  centerSubLabel?: string;
  centerColorClass?: string;
  size?: number;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  const radius = 54;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;

  const computed = segments.reduce<
    Array<ChartSegment & { pct: number; dashLen: number; offset: number }>
  >((acc, seg) => {
    const val = Math.max(0, seg.value);
    const pct = total > 0 ? Math.round((val / total) * 100) : 0;
    const dashLen = total > 0 ? (val / total) * circumference : 0;
    const prevUsed = acc.reduce((sum, item) => sum + item.dashLen, 0);
    acc.push({ ...seg, value: val, pct, dashLen, offset: -prevUsed });
    return acc;
  }, []);

  const active = hoveredIdx !== null ? computed[hoveredIdx] : null;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div
        className="relative shrink-0 flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={strokeWidth}
          />
          {total > 0 &&
            computed.map((seg, idx) =>
              seg.dashLen <= 0 ? null : (
                <circle
                  key={seg.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={hoveredIdx === idx ? strokeWidth + 3 : strokeWidth}
                  strokeDasharray={`${Math.max(seg.dashLen - 1.5, 0)} ${circumference}`}
                  strokeDashoffset={seg.offset}
                  strokeLinecap="butt"
                  className="transition-all duration-300 cursor-pointer"
                  opacity={hoveredIdx === null || hoveredIdx === idx ? 1 : 0.4}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              )
            )}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
          <span
            className={`text-xl font-black tracking-tight ${
              active ? "text-white" : centerColorClass
            }`}
          >
            {active ? `${active.pct}%` : centerValue}
          </span>
          <span className="text-[10px] uppercase tracking-wider text-white/45 truncate max-w-[90px]">
            {active ? active.label : centerSubLabel || "Total"}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full grid grid-cols-1 gap-2">
        {computed.map((seg, idx) => (
          <div
            key={seg.label}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border transition-all cursor-default ${
              hoveredIdx === idx
                ? "bg-white/8 border-white/20"
                : "bg-white/3 border-white/6"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span className="text-xs text-white/80 truncate">{seg.label}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0 text-xs">
              <span className="font-bold text-white/90">{seg.value}</span>
              <span className="text-[11px] text-white/40 w-9 text-right">
                {seg.pct}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface VerticalBarItem {
  label: string;
  value: number;
  max?: number;
  color?: string;
  hint?: string;
}

export function VerticalBarChart({
  bars,
  unit = "%",
  height = 148,
}: {
  bars: VerticalBarItem[];
  unit?: string;
  height?: number;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const maxVal = Math.max(
    1,
    ...bars.map((b) => (b.max !== undefined ? b.max : b.value))
  );

  return (
    <div className="w-full flex flex-col gap-2">
      <div
        className="w-full flex items-end justify-between gap-2.5 pt-5 pb-1 border-b border-white/10"
        style={{ height }}
      >
        {bars.map((bar, idx) => {
          const pct = Math.max(
            4,
            Math.min(100, Math.round((bar.value / maxVal) * 100))
          );
          return (
            <div
              key={`${bar.label}-${idx}`}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              className="flex-1 h-full flex flex-col items-center justify-end gap-1.5 group"
            >
              <span
                className={`text-[11px] font-bold transition-colors ${
                  hovered === idx ? "text-white" : "text-white/75"
                }`}
              >
                {bar.value}
                {unit}
              </span>
              <div className="w-full max-w-[44px] flex-1 bg-white/4 rounded-t-lg flex items-end overflow-hidden border border-white/6">
                <div
                  className="w-full rounded-t-lg transition-all duration-500"
                  style={{
                    height: `${pct}%`,
                    background:
                      bar.color ||
                      "linear-gradient(180deg, #6366f1 0%, #34d399 100%)",
                    opacity: hovered === null || hovered === idx ? 1 : 0.65,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex items-start justify-between gap-2.5">
        {bars.map((bar, idx) => (
          <div key={`${bar.label}-lbl-${idx}`} className="flex-1 text-center min-w-0">
            <p className="text-[11px] text-white/60 truncate" title={bar.hint || bar.label}>
              {bar.label}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface HorizontalBarItem {
  label: string;
  value: number;
  max?: number;
  subLabel?: string;
  color?: string;
}

export function HorizontalBarGraph({
  rows,
  unit = "%",
}: {
  rows: HorizontalBarItem[];
  unit?: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      {rows.map((row) => {
        const max = row.max ?? 100;
        const pct = Math.max(0, Math.min(100, Math.round((row.value / max) * 100)));
        return (
          <div key={row.label} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs gap-2">
              <span className="text-white/80 font-medium truncate">
                {row.label}
              </span>
              <span className="font-bold text-white/90 shrink-0">
                {row.value}
                {unit}
                {row.subLabel ? (
                  <span className="text-white/40 font-normal ml-1.5">
                    ({row.subLabel})
                  </span>
                ) : null}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-white/6 border border-white/6 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${pct}%`,
                  background:
                    row.color ||
                    "linear-gradient(90deg, #6366f1 0%, #34d399 100%)",
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
