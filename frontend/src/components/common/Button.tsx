import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-gradient-to-r from-app-brand via-app-brandAlt/90 to-app-gold/90 text-slate-950 shadow-glow hover:brightness-110 disabled:from-app-brand/45 disabled:to-app-brandAlt/45",
  secondary:
    "border border-app-line/25 bg-app-panel-alt/75 text-app-text hover:border-app-brand/30 hover:bg-app-soft/50",
  ghost:
    "border border-transparent bg-transparent text-app-muted hover:border-app-line/20 hover:bg-app-panel/40 hover:text-app-text",
  danger:
    "border border-app-danger/30 bg-app-danger/15 text-app-danger hover:bg-app-danger/20"
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-10 rounded-xl px-4 text-sm",
  md: "h-11 rounded-2xl px-5 text-sm",
  lg: "h-12 rounded-2xl px-6 text-sm"
};

export function Button({
  className,
  children,
  leadingIcon,
  trailingIcon,
  size = "md",
  variant = "primary",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition duration-200 disabled:cursor-not-allowed hover:-translate-y-0.5",
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {leadingIcon}
      {children}
      {trailingIcon}
    </button>
  );
}
