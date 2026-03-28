import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode
} from "react";
import { CheckCircle2, Info, TriangleAlert, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";

export type ToastTone = "success" | "info" | "warning" | "error";

interface ToastRecord {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
}

interface ToastContextValue {
  pushToast: (toast: Omit<ToastRecord, "id">) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const toneStyles: Record<
  ToastTone,
  { icon: typeof Info; border: string; iconClass: string }
> = {
  success: {
    icon: CheckCircle2,
    border: "border-app-success/40",
    iconClass: "text-app-success"
  },
  info: {
    icon: Info,
    border: "border-app-info/40",
    iconClass: "text-app-info"
  },
  warning: {
    icon: TriangleAlert,
    border: "border-app-warning/40",
    iconClass: "text-app-warning"
  },
  error: {
    icon: XCircle,
    border: "border-app-danger/40",
    iconClass: "text-app-danger"
  }
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);

  const pushToast = useCallback((toast: Omit<ToastRecord, "id">) => {
    const id = crypto.randomUUID();
    const record = { id, ...toast };

    setToasts((current) => [record, ...current].slice(0, 5));

    window.setTimeout(() => {
      setToasts((current) => current.filter((entry) => entry.id !== id));
    }, 4200);
  }, []);

  const value = useMemo(() => ({ pushToast }), [pushToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed right-4 top-4 z-[90] flex w-full max-w-sm flex-col gap-3">
        {toasts.map((toast) => {
          const style = toneStyles[toast.tone];
          const Icon = style.icon;

          return (
            <div
              key={toast.id}
              className={cn(
                "pointer-events-auto rounded-2xl border bg-app-panel/95 p-4 shadow-panel backdrop-blur-xl",
                style.border
              )}
            >
              <div className="flex items-start gap-3">
                <div className={cn("mt-0.5", style.iconClass)}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-app-text">{toast.title}</p>
                  {toast.description ? (
                    <p className="mt-1 text-sm text-app-muted">{toast.description}</p>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used within ToastProvider.");
  }

  return context;
}
