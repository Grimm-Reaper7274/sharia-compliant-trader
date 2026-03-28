import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/cn";

interface StatCardProps {
  label: string;
  value: string;
  icon?: ReactNode;
  delta?: string;
  tone?: "neutral" | "positive" | "negative";
  helper?: string;
}

export function StatCard({
  label,
  value,
  icon,
  delta,
  tone = "neutral",
  helper
}: StatCardProps) {
  const deltaTone =
    tone === "positive"
      ? "text-app-success"
      : tone === "negative"
        ? "text-app-danger"
        : "text-app-info";

  return (
    <div className="soft-panel depth-panel hover-lift p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-app-muted">{label}</p>
          <p className="mt-3 font-display text-3xl font-semibold tracking-tight text-app-text">
            {value}
          </p>
        </div>
        {icon ? (
          <div className="rounded-2xl border border-app-line/20 bg-app-panel/60 p-2.5 text-app-brand">
            {icon}
          </div>
        ) : null}
      </div>
      {(delta || helper) && (
        <div className="mt-5 flex items-center justify-between gap-3 text-sm">
          {delta ? (
            <div className={cn("inline-flex items-center gap-1.5 font-medium", deltaTone)}>
              {tone === "negative" ? (
                <ArrowDownRight className="h-4 w-4" />
              ) : (
                <ArrowUpRight className="h-4 w-4" />
              )}
              {delta}
            </div>
          ) : (
            <span />
          )}
          {helper ? <span className="text-app-muted">{helper}</span> : null}
        </div>
      )}
    </div>
  );
}
