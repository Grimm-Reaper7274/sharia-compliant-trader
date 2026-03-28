import type { ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}

export function Modal({ open, title, onClose, children, className }: ModalProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md">
      <div className={cn("section-shell w-full max-w-2xl", className)}>
        <div className="mb-5 flex items-center justify-between gap-4">
          <h3 className="font-display text-xl font-semibold text-app-text">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-xl border border-app-line/20 p-2 text-app-muted transition hover:border-app-line/35 hover:bg-app-panel-alt/70 hover:text-app-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
