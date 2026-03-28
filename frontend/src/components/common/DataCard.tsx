import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface DataCardProps {
  title?: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function DataCard({
  title,
  description,
  action,
  icon,
  children,
  className
}: DataCardProps) {
  return (
    <section className={cn("section-shell depth-panel chrome-line hover-lift", className)}>
      {(title || description || action || icon) && (
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {icon ? (
              <div className="rounded-2xl border border-app-line/20 bg-app-panel-alt/70 p-2.5 text-app-brand">
                {icon}
              </div>
            ) : null}
            <div>
              {title ? (
                <h3 className="font-display text-lg font-semibold text-app-text">{title}</h3>
              ) : null}
              {description ? (
                <p className="mt-1 text-sm text-app-muted">{description}</p>
              ) : null}
            </div>
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      )}
      {children}
    </section>
  );
}
