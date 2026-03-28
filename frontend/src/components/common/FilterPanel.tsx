import type { ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";

interface FilterPanelProps {
  title: string;
  description?: string;
  children: ReactNode;
}

export function FilterPanel({ title, description, children }: FilterPanelProps) {
  return (
    <section className="section-shell">
      <div className="mb-5 flex items-start gap-3">
        <div className="rounded-2xl border border-app-line/20 bg-app-panel-alt/70 p-2.5 text-app-brand">
          <SlidersHorizontal className="h-5 w-5" />
        </div>
        <div>
          <h3 className="font-display text-lg font-semibold text-app-text">{title}</h3>
          {description ? <p className="mt-1 text-sm text-app-muted">{description}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}
