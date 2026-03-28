import { ShieldAlert, ShieldCheck, ShieldX } from "lucide-react";
import { cn } from "@/lib/cn";
import { getComplianceLabel } from "@/lib/screening";
import type { ComplianceTone } from "@/types/app";

interface ComplianceBadgeProps {
  tone: ComplianceTone;
  size?: "sm" | "md";
}

const toneStyles: Record<ComplianceTone, { className: string; Icon: typeof ShieldCheck }> = {
  halal: {
    className: "border-app-success/30 bg-app-success/12 text-app-success",
    Icon: ShieldCheck
  },
  doubtful: {
    className: "border-app-warning/30 bg-app-warning/12 text-app-warning",
    Icon: ShieldAlert
  },
  non_compliant: {
    className: "border-app-danger/30 bg-app-danger/12 text-app-danger",
    Icon: ShieldX
  }
};

export function ComplianceBadge({ tone, size = "md" }: ComplianceBadgeProps) {
  const { className, Icon } = toneStyles[tone];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border font-medium",
        size === "sm" ? "px-3 py-1 text-xs" : "px-3.5 py-1.5 text-sm",
        className
      )}
    >
      <Icon className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />
      {getComplianceLabel(tone)}
    </span>
  );
}
