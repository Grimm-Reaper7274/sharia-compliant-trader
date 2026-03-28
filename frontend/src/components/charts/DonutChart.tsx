import { formatPercent } from "@/lib/format";

interface Segment {
  label: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  segments: Segment[];
  centerLabel: string;
  centerValue: string;
}

export function DonutChart({ segments, centerLabel, centerValue }: DonutChartProps) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0) || 1;
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
      <div className="relative h-44 w-44 shrink-0">
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="rgba(112,118,152,0.14)"
            strokeWidth="16"
          />
          {segments.map((segment) => {
            const length = (segment.value / total) * circumference;
            const dashOffset = circumference - offset;
            offset += length;

            return (
              <circle
                key={segment.label}
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={segment.color}
                strokeWidth="16"
                strokeLinecap="round"
                strokeDasharray={`${length} ${circumference - length}`}
                strokeDashoffset={dashOffset}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xs uppercase tracking-[0.2em] text-app-muted">{centerLabel}</span>
          <span className="mt-2 font-display text-3xl font-semibold text-app-text">
            {centerValue}
          </span>
        </div>
      </div>
      <div className="grid flex-1 gap-3">
        {segments.map((segment) => (
          <div
            key={segment.label}
            className="flex items-center justify-between rounded-2xl border border-app-line/15 bg-app-panel-alt/40 px-4 py-3"
          >
            <div className="flex items-center gap-3">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: segment.color }}
              />
              <span className="text-sm text-app-text">{segment.label}</span>
            </div>
            <span className="text-sm font-medium text-app-muted">
              {formatPercent(segment.value / total)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
