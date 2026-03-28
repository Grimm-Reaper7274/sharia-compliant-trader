import { Search } from "lucide-react";
import { cn } from "@/lib/cn";

interface SearchBarProps {
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  className?: string;
}

export function SearchBar({
  value,
  placeholder,
  onChange,
  onSubmit,
  className
}: SearchBarProps) {
  return (
    <form
      className={cn(
        "flex h-12 w-full items-center gap-3 rounded-2xl border border-app-line/20 bg-app-panel/70 px-4 transition focus-within:border-app-brand/60 focus-within:bg-app-panel-alt/70 focus-within:shadow-glow",
        className
      )}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.();
      }}
    >
      <Search className="h-4 w-4 text-app-muted" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-full flex-1 border-none bg-transparent text-sm text-app-text outline-none placeholder:text-app-muted/70"
        placeholder={placeholder}
      />
    </form>
  );
}
