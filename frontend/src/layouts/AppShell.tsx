import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Clock3 } from "lucide-react";
import { Drawer } from "@/components/common/Drawer";
import { AnimatedBackdrop } from "@/components/layout/AnimatedBackdrop";
import { Sidebar } from "@/components/layout/Sidebar";
import { Navbar } from "@/components/layout/Navbar";
import { formatCompactDateTime } from "@/lib/format";
import { getNotifications } from "@/services/appService";

export function AppShell() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const notifications = getNotifications();

  return (
    <div className="relative isolate min-h-screen bg-app-bg text-app-text">
      <AnimatedBackdrop />
      <div className="flex min-h-screen">
        <div className="hidden w-[300px] shrink-0 lg:block">
          <Sidebar />
        </div>
        <div className="flex min-h-screen flex-1 flex-col">
          <Navbar
            query={query}
            onQueryChange={setQuery}
            onMenuClick={() => setMobileSidebarOpen(true)}
            onNotificationsClick={() => setNotificationsOpen(true)}
            notificationCount={notifications.length}
          />
          <main className="flex-1">
            <Outlet />
          </main>
        </div>
      </div>

      <Drawer
        open={mobileSidebarOpen}
        title="Navigation"
        side="left"
        onClose={() => setMobileSidebarOpen(false)}
      >
        <Sidebar compact onNavigate={() => setMobileSidebarOpen(false)} />
      </Drawer>

      <Drawer
        open={notificationsOpen}
        title="Notifications"
        onClose={() => setNotificationsOpen(false)}
      >
        <div className="space-y-3">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className="rounded-3xl border border-app-line/15 bg-app-panel-alt/50 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-app-text">{notification.title}</p>
                  <p className="mt-2 text-sm leading-6 text-app-muted">
                    {notification.description}
                  </p>
                </div>
              </div>
              <div className="mt-4 inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-app-muted">
                <Clock3 className="h-3.5 w-3.5" />
                {formatCompactDateTime(notification.createdAt)}
              </div>
            </div>
          ))}
        </div>
      </Drawer>
    </div>
  );
}
