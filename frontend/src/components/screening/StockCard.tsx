import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { ComplianceBadge } from "@/components/common/ComplianceBadge";
import { formatCurrency } from "@/lib/format";
import type { ComplianceTone } from "@/types/app";

interface StockCardProps {
  symbol: string;
  companyName: string;
  sector: string;
  price: number;
  changePercent: number;
  focus?: string;
  tone?: ComplianceTone;
  action?: ReactNode;
  exchange?: string;
  currency?: string;
}

export function StockCard({
  symbol,
  companyName,
  sector,
  price,
  changePercent,
  focus,
  tone,
  action,
  exchange,
  currency
}: StockCardProps) {
  const positive = changePercent >= 0;

  return (
    <div className="soft-panel depth-panel hover-lift p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="font-display text-xl font-semibold text-app-text">{symbol}</span>
            {tone ? <ComplianceBadge tone={tone} size="sm" /> : null}
          </div>
          <p className="mt-1 text-sm text-app-text">{companyName}</p>
          <p className="mt-1 text-xs uppercase tracking-[0.18em] text-app-muted">
            {sector}
            {exchange ? ` · ${exchange}` : ""}
          </p>
        </div>
        <div className="text-right">
          <p className="font-medium text-app-text">{formatCurrency(price, currency ?? "ZAR")}</p>
          <div
            className={`mt-1 inline-flex items-center gap-1 text-sm ${
              positive ? "text-app-success" : "text-app-danger"
            }`}
          >
            {positive ? (
              <ArrowUpRight className="h-4 w-4" />
            ) : (
              <ArrowDownRight className="h-4 w-4" />
            )}
            {(changePercent * 100).toFixed(2)}%
          </div>
        </div>
      </div>
      {focus ? <p className="mt-4 text-sm leading-6 text-app-muted">{focus}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
