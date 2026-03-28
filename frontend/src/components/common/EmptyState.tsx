import type { ReactNode } from "react";

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="section-shell flex min-h-[260px] flex-col items-center justify-center text-center">
      {icon ? (
        <div className="mb-4 rounded-3xl border border-app-line/15 bg-app-panel-alt/70 p-4 text-app-brand">
          {icon}
        </div>
      ) : null}
      <h3 className="font-display text-2xl font-semibold text-app-text">{title}</h3>
      <p className="mt-3 max-w-md text-sm leading-7 text-app-muted">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
