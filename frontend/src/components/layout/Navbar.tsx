import { Bell, Menu, MoonStar, Search, SunMedium } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { SearchBar } from "@/components/common/SearchBar";
import { useTheme } from "@/providers/ThemeProvider";

interface NavbarProps {
  query: string;
  onQueryChange: (value: string) => void;
  onMenuClick: () => void;
  onNotificationsClick: () => void;
  notificationCount: number;
}

export function Navbar({
  query,
  onQueryChange,
  onMenuClick,
  onNotificationsClick,
  notificationCount
}: NavbarProps) {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-30 border-b border-app-line/10 bg-app-bg/55 backdrop-blur-2xl">
      <div className="page-frame flex items-center gap-4 py-4">
        <button
          onClick={onMenuClick}
          className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-app-line/15 bg-app-panel/60 text-app-text lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="hidden min-w-[320px] flex-1 lg:block">
          <SearchBar
            value={query}
            onChange={onQueryChange}
            placeholder="Search JSE ticker, bank benchmark, or compliance trail"
            onSubmit={() => navigate(`/screening?symbol=${encodeURIComponent(query)}`)}
          />
        </div>
        <div className="ml-auto flex items-center gap-3">
          <button
            onClick={toggleTheme}
            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-app-line/15 bg-app-panel/60 text-app-muted transition hover:border-app-line/35 hover:bg-app-panel-alt/70 hover:text-app-text"
          >
            {theme === "midnight" ? (
              <MoonStar className="h-4 w-4" />
            ) : (
              <SunMedium className="h-4 w-4" />
            )}
          </button>
          <button
            onClick={onNotificationsClick}
            className="relative inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-app-line/15 bg-app-panel/60 text-app-muted transition hover:border-app-line/35 hover:bg-app-panel-alt/70 hover:text-app-text"
          >
            <Bell className="h-4 w-4" />
            {notificationCount > 0 ? (
              <span className="absolute right-2 top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-app-warning px-1 text-[10px] font-semibold text-slate-950">
                {notificationCount}
              </span>
            ) : null}
          </button>
          <div className="hidden items-center gap-3 rounded-2xl border border-app-line/15 bg-app-panel/60 px-3 py-2.5 md:flex">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-app-brand via-app-brandAlt to-app-gold text-xs font-semibold text-slate-950 shadow-glow">
              MI
            </div>
            <div>
              <p className="text-sm font-medium text-app-text">Muhammad Ibrahim</p>
              <p className="text-xs text-app-muted">JSE portfolio lead</p>
            </div>
          </div>
          <button
            onClick={() => navigate(`/screening?symbol=${encodeURIComponent(query)}`)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-app-line/15 bg-app-panel/60 text-app-muted transition hover:border-app-line/35 hover:bg-app-panel-alt/70 hover:text-app-text lg:hidden"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
