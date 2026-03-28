import {
  BarChart3,
  Bookmark,
  Calculator,
  LayoutDashboard,
  ScanSearch,
  Settings2
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { cn } from "@/lib/cn";

const navigationItems = [
  {
    to: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard
  },
  {
    to: "/screening",
    label: "Screening",
    icon: ScanSearch
  },
  {
    to: "/portfolio",
    label: "Portfolio",
    icon: BarChart3
  },
  {
    to: "/purification",
    label: "Purification",
    icon: Calculator
  },
  {
    to: "/watchlist",
    label: "Watchlist",
    icon: Bookmark
  },
  {
    to: "/settings",
    label: "Settings",
    icon: Settings2
  }
];

interface SidebarProps {
  compact?: boolean;
  onNavigate?: () => void;
}

export function Sidebar({ compact = false, onNavigate }: SidebarProps) {
  return (
    <aside className="h-full w-full border-r border-app-line/10 bg-app-panel/45 backdrop-blur-2xl">
      <div className="border-b border-app-line/10 px-5 py-5">
        <div className="soft-panel depth-panel chrome-line p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-app-brand">
            Sharia-Compliant Trader
          </p>
          <h2 className="mt-3 font-display text-2xl font-semibold text-app-text">
            South African halal trading intelligence.
          </h2>
          {!compact ? (
            <p className="mt-3 text-sm leading-6 text-app-muted">
              Screen JSE issuers, benchmark South African banks, fund execution, and
              track purification from one control surface.
            </p>
          ) : null}
        </div>
      </div>
      <nav className="space-y-2 p-4">
        {navigationItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  "group flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition duration-200",
                  isActive
                    ? "border border-app-brand/30 bg-app-brand/12 text-app-text shadow-glow"
                    : "text-app-muted hover:bg-app-panel-alt/45 hover:text-app-text hover:translate-x-1"
                )
              }
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}
