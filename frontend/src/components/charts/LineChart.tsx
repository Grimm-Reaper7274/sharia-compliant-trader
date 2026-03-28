import { cn } from "@/lib/cn";

interface Point {
  label: string;
  value: number;
}

interface LineChartProps {
  data: Point[];
  className?: string;
}

export function LineChart({ data, className }: LineChartProps) {
  if (data.length === 0) {
    return null;
  }

  const width = 420;
  const height = 180;
  const padding = 18;
  const max = Math.max(...data.map((point) => point.value), 1);

  const points = data.map((point, index) => {
    const x =
      padding + (index * (width - padding * 2)) / Math.max(1, data.length - 1);
    const y = height - padding - (point.value / max) * (height - padding * 2);
    return { ...point, x, y };
  });

  const path = points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.y}`).join(" ");
  const lastPoint = points[points.length - 1];
  const areaPath = `${path} L${lastPoint?.x ?? 0},${height - padding} L${points[0]?.x ?? 0},${height - padding} Z`;

  return (
    <div className={cn("w-full", className)}>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-56 w-full">
        <defs>
          <linearGradient id="chart-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(26,188,156,0.42)" />
            <stop offset="100%" stopColor="rgba(26,188,156,0)" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((line) => (
          <line
            key={line}
            x1={padding}
            x2={width - padding}
            y1={height - padding - line * (height - padding * 2)}
            y2={height - padding - line * (height - padding * 2)}
            stroke="rgba(112,118,152,0.2)"
            strokeDasharray="6 6"
          />
        ))}
        <path d={areaPath} fill="url(#chart-area)" />
        <path d={path} fill="none" stroke="rgb(26,188,156)" strokeWidth="3" strokeLinecap="round" />
        {points.map((point) => (
          <circle
            key={point.label}
            cx={point.x}
            cy={point.y}
            r="4.5"
            fill="rgb(4,10,21)"
            stroke="rgb(26,188,156)"
            strokeWidth="2"
          />
        ))}
      </svg>
      <div className="mt-2 grid grid-cols-5 gap-2 text-xs text-app-muted">
        {data.map((point) => (
          <div key={point.label}>{point.label}</div>
        ))}
      </div>
    </div>
  );
}
