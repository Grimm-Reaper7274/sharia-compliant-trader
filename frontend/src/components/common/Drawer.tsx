import type { ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

interface DrawerProps {
  open: boolean;
  title: string;
  onClose: () => void;
  side?: "left" | "right";
  children: ReactNode;
  className?: string;
}

export function Drawer({
  open,
  title,
  onClose,
  side = "right",
  children,
  className
}: DrawerProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[85] bg-slate-950/60 backdrop-blur-md">
      <div
        className={cn(
          "absolute inset-y-0 w-full max-w-md border-app-line/20 bg-app-panel/95 shadow-panel",
          side === "right" ? "right-0 border-l" : "left-0 border-r",
          className
        )}
      >
        <div className="flex items-center justify-between border-b border-app-line/15 px-5 py-4">
          <h3 className="font-display text-lg font-semibold text-app-text">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-xl border border-app-line/20 p-2 text-app-muted transition hover:border-app-line/35 hover:bg-app-panel-alt/70 hover:text-app-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="h-[calc(100vh-65px)] overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}
