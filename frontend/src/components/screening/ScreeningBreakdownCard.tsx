import { CheckCircle2, CircleAlert } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";

interface ScreeningBreakdownCardProps {
  label: string;
  description: string;
  actual: number;
  threshold: number;
  operator: "<" | "<=";
  passed: boolean;
}

export function ScreeningBreakdownCard({
  label,
  description,
  actual,
  threshold,
  operator,
  passed
}: ScreeningBreakdownCardProps) {
  const progress = Math.min(actual / Math.max(threshold, 0.0001), 1.6);

  return (
    <div className="soft-panel p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium text-app-text">{label}</p>
          <p className="mt-1 text-sm leading-6 text-app-muted">{description}</p>
        </div>
        <div
          className={cn(
            "rounded-2xl border p-2.5",
            passed
              ? "border-app-success/25 bg-app-success/10 text-app-success"
              : "border-app-danger/25 bg-app-danger/10 text-app-danger"
          )}
        >
          {passed ? <CheckCircle2 className="h-5 w-5" /> : <CircleAlert className="h-5 w-5" />}
        </div>
      </div>
      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="text-app-muted">Actual</span>
          <span className="font-medium text-app-text">
            {formatPercent(actual)} {operator} {formatPercent(threshold)}
          </span>
        </div>
        <div className="h-2 rounded-full bg-app-soft/50">
          <div
            className={cn(
              "h-2 rounded-full transition-all",
              passed ? "bg-app-success" : "bg-app-danger"
            )}
            style={{ width: `${Math.min(progress * 100, 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
