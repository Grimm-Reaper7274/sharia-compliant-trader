import { createBrowserRouter } from "react-router-dom";
import { AppShell } from "@/layouts/AppShell";
import { DashboardPage } from "@/pages/DashboardPage";
import { LandingPage } from "@/pages/LandingPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { PortfolioPage } from "@/pages/PortfolioPage";
import { PurificationPage } from "@/pages/PurificationPage";
import { ScreeningDetailsPage } from "@/pages/ScreeningDetailsPage";
import { ScreeningPage } from "@/pages/ScreeningPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { WatchlistPage } from "@/pages/WatchlistPage";

export const appRouter = createBrowserRouter([
  {
    path: "/",
    element: <LandingPage />
  },
  {
    element: <AppShell />,
    children: [
      {
        path: "/dashboard",
        element: <DashboardPage />
      },
      {
        path: "/screening",
        element: <ScreeningPage />
      },
      {
        path: "/screening/:runId",
        element: <ScreeningDetailsPage />
      },
      {
        path: "/portfolio",
        element: <PortfolioPage />
      },
      {
        path: "/purification",
        element: <PurificationPage />
      },
      {
        path: "/watchlist",
        element: <WatchlistPage />
      },
      {
        path: "/settings",
        element: <SettingsPage />
      }
    ]
  },
  {
    path: "*",
    element: <NotFoundPage />
  }
]);
