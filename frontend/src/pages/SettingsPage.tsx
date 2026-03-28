import { useEffect, useState } from "react";
import { Bell, Landmark, Palette, Save, ShieldCheck, UserRound, WalletCards } from "lucide-react";
import { Button } from "@/components/common/Button";
import { DataCard } from "@/components/common/DataCard";
import { PageHeader } from "@/components/common/PageHeader";
import { Skeleton } from "@/components/common/Skeleton";
import { useAsyncData } from "@/hooks/useAsyncData";
import { loadSettingsData } from "@/services/appService";
import { updateBankLinkStatus } from "@/services/marketAccessService";
import { saveSettings } from "@/services/settingsService";
import { useTheme } from "@/providers/ThemeProvider";
import { useToast } from "@/providers/ToastProvider";
import type { SouthAfricanBankLink, UserSettings } from "@/types/app";

export function SettingsPage() {
  const { pushToast } = useToast();
  const { setTheme } = useTheme();
  const { data, loading } = useAsyncData(() => loadSettingsData(), []);
  const [settings, setLocalSettings] = useState<UserSettings | null>(null);
  const [bankLinks, setBankLinks] = useState<SouthAfricanBankLink[]>([]);
  const connectors = data?.connectors ?? [];

  useEffect(() => {
    if (data) {
      setLocalSettings(data.settings);
      setBankLinks(data.bankLinks);
    }
  }, [data]);

  if (loading || !settings) {
    return (
      <div className="page-frame space-y-6">
        <Skeleton className="h-40 rounded-[32px]" />
        <Skeleton className="h-96 rounded-[32px]" />
      </div>
    );
  }

  return (
    <div className="page-frame">
      <PageHeader
        eyebrow="Settings"
        title="Tune profile, South African market defaults, and funding routes."
        description="Keep the workspace aligned with how you review JSE issuers, link South African banks, and stage self-directed trades."
        actions={
          <Button
            leadingIcon={<Save className="h-4 w-4" />}
            onClick={() => {
              saveSettings(settings);
              setTheme(settings.appearance.theme);
              pushToast({
                tone: "success",
                title: "Settings saved",
                description: "Profile, appearance, and screening preferences were updated."
              });
            }}
          >
            Save changes
          </Button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <DataCard
          title="Profile"
          description="Basic identity information for the workspace."
          icon={<UserRound className="h-5 w-5" />}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-sm text-app-muted">Full name</span>
              <input
                className="input-shell"
                value={settings.profile.name}
                onChange={(event) =>
                  setLocalSettings((current) =>
                    current
                      ? {
                          ...current,
                          profile: { ...current.profile, name: event.target.value }
                        }
                      : current
                  )
                }
              />
            </label>
            <label className="grid gap-2">
              <span className="text-sm text-app-muted">Role</span>
              <input
                className="input-shell"
                value={settings.profile.role}
                onChange={(event) =>
                  setLocalSettings((current) =>
                    current
                      ? {
                          ...current,
                          profile: { ...current.profile, role: event.target.value }
                        }
                      : current
                  )
                }
              />
            </label>
            <label className="grid gap-2 md:col-span-2">
              <span className="text-sm text-app-muted">Email</span>
              <input
                className="input-shell"
                value={settings.profile.email}
                onChange={(event) =>
                  setLocalSettings((current) =>
                    current
                      ? {
                          ...current,
                          profile: { ...current.profile, email: event.target.value }
                        }
                      : current
                  )
                }
              />
            </label>
          </div>
        </DataCard>

        <DataCard
          title="Notifications"
          description="Control which operational events surface in the workspace."
          icon={<Bell className="h-5 w-5" />}
        >
          <div className="space-y-3">
            {[
              ["screeningComplete", "Completed screenings"],
              ["dueReviews", "Due review alerts"],
              ["watchlistMoves", "Watchlist movement"],
              ["scholarNotes", "Scholar review notes"]
            ].map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between rounded-[28px] border border-app-line/15 bg-app-panel-alt/40 px-5 py-4"
              >
                <span className="text-sm text-app-text">{label}</span>
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-emerald-400"
                  checked={settings.notifications[key as keyof UserSettings["notifications"]]}
                  onChange={(event) =>
                    setLocalSettings((current) =>
                      current
                        ? {
                            ...current,
                            notifications: {
                              ...current.notifications,
                              [key]: event.target.checked
                            }
                          }
                        : current
                    )
                  }
                />
              </label>
            ))}
          </div>
        </DataCard>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1fr]">
        <DataCard
          title="Appearance"
          description="Choose a visual mode that fits your review style."
          icon={<Palette className="h-5 w-5" />}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-sm text-app-muted">Theme</span>
              <select
                className="input-shell"
                value={settings.appearance.theme}
                onChange={(event) =>
                  setLocalSettings((current) =>
                    current
                      ? {
                          ...current,
                          appearance: {
                            ...current.appearance,
                            theme: event.target.value as UserSettings["appearance"]["theme"]
                          }
                        }
                      : current
                  )
                }
              >
                <option value="midnight">Midnight Emerald</option>
                <option value="graphite">Graphite Blue</option>
              </select>
            </label>
            <label className="grid gap-2">
              <span className="text-sm text-app-muted">Density</span>
              <select
                className="input-shell"
                value={settings.appearance.density}
                onChange={(event) =>
                  setLocalSettings((current) =>
                    current
                      ? {
                          ...current,
                          appearance: {
                            ...current.appearance,
                            density: event.target.value as UserSettings["appearance"]["density"]
                          }
                        }
                      : current
                  )
                }
              >
                <option value="comfortable">Comfortable</option>
                <option value="compact">Compact</option>
              </select>
            </label>
          </div>
        </DataCard>

        <DataCard
          title="Screening defaults"
          description="Set the defaults that shape every new screening workflow."
          icon={<ShieldCheck className="h-5 w-5" />}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-sm text-app-muted">Default currency</span>
              <input
                className="input-shell"
                value={settings.screening.defaultCurrency}
                onChange={(event) =>
                  setLocalSettings((current) =>
                    current
                      ? {
                          ...current,
                          screening: {
                            ...current.screening,
                            defaultCurrency: event.target.value.toUpperCase()
                          }
                        }
                      : current
                  )
                }
              />
            </label>
            <label className="grid gap-2">
              <span className="text-sm text-app-muted">Default source provider</span>
              <input
                className="input-shell"
                value={settings.screening.defaultSourceProvider}
                onChange={(event) =>
                  setLocalSettings((current) =>
                    current
                      ? {
                          ...current,
                          screening: {
                            ...current.screening,
                            defaultSourceProvider: event.target.value
                          }
                        }
                      : current
                  )
                }
              />
            </label>
            <label className="flex items-center justify-between rounded-[28px] border border-app-line/15 bg-app-panel-alt/40 px-5 py-4 md:col-span-2">
              <span className="text-sm text-app-text">Auto-save screened symbols to watchlist</span>
              <input
                type="checkbox"
                className="h-5 w-5 accent-emerald-400"
                checked={settings.screening.autoSaveWatchlist}
                onChange={(event) =>
                  setLocalSettings((current) =>
                    current
                      ? {
                          ...current,
                          screening: {
                            ...current.screening,
                            autoSaveWatchlist: event.target.checked
                          }
                        }
                      : current
                  )
                }
              />
            </label>
            <label className="flex items-center justify-between rounded-[28px] border border-app-line/15 bg-app-panel-alt/40 px-5 py-4 md:col-span-2">
              <span className="text-sm text-app-text">Highlight pending governance reviews</span>
              <input
                type="checkbox"
                className="h-5 w-5 accent-emerald-400"
                checked={settings.screening.showPendingReviews}
                onChange={(event) =>
                  setLocalSettings((current) =>
                    current
                      ? {
                          ...current,
                          screening: {
                            ...current.screening,
                            showPendingReviews: event.target.checked
                          }
                        }
                      : current
                  )
                  }
                />
              </label>
            <label className="flex items-center justify-between rounded-[28px] border border-app-line/15 bg-app-panel-alt/40 px-5 py-4 md:col-span-2">
              <span className="text-sm text-app-text">Show South African bank benchmarks</span>
              <input
                type="checkbox"
                className="h-5 w-5 accent-emerald-400"
                checked={settings.screening.showBankBenchmarks}
                onChange={(event) =>
                  setLocalSettings((current) =>
                    current
                      ? {
                          ...current,
                          screening: {
                            ...current.screening,
                            showBankBenchmarks: event.target.checked
                          }
                        }
                      : current
                  )
                }
              />
            </label>
          </div>
        </DataCard>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1fr]">
        <DataCard
          title="South Africa locale"
          description="Local market defaults for the JSE-focused operating model."
          icon={<Landmark className="h-5 w-5" />}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-sm text-app-muted">Region</span>
              <input
                className="input-shell"
                value={settings.locale.region}
                onChange={(event) =>
                  setLocalSettings((current) =>
                    current
                      ? {
                          ...current,
                          locale: { ...current.locale, region: event.target.value }
                        }
                      : current
                  )
                }
              />
            </label>
            <label className="grid gap-2">
              <span className="text-sm text-app-muted">Exchange</span>
              <input
                className="input-shell"
                value={settings.locale.exchange}
                onChange={(event) =>
                  setLocalSettings((current) =>
                    current
                      ? {
                          ...current,
                          locale: { ...current.locale, exchange: event.target.value.toUpperCase() }
                        }
                      : current
                  )
                }
              />
            </label>
            <label className="grid gap-2">
              <span className="text-sm text-app-muted">Timezone</span>
              <input
                className="input-shell"
                value={settings.locale.timezone}
                onChange={(event) =>
                  setLocalSettings((current) =>
                    current
                      ? {
                          ...current,
                          locale: { ...current.locale, timezone: event.target.value }
                        }
                      : current
                  )
                }
              />
            </label>
            <label className="grid gap-2">
              <span className="text-sm text-app-muted">Currency</span>
              <input
                className="input-shell"
                value={settings.locale.currency}
                onChange={(event) =>
                  setLocalSettings((current) =>
                    current
                      ? {
                          ...current,
                          locale: { ...current.locale, currency: event.target.value.toUpperCase() }
                        }
                      : current
                  )
                }
              />
            </label>
          </div>
        </DataCard>

        <DataCard
          title="Execution defaults"
          description="Control how the self-directed trade workflow behaves by default."
          icon={<WalletCards className="h-5 w-5" />}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-sm text-app-muted">Preferred route</span>
              <select
                className="input-shell"
                value={settings.execution.preferredRoute}
                onChange={(event) =>
                  setLocalSettings((current) =>
                    current
                      ? {
                          ...current,
                          execution: {
                            ...current.execution,
                            preferredRoute: event.target.value as UserSettings["execution"]["preferredRoute"]
                          }
                        }
                      : current
                  )
                }
              >
                <option value="independent">Independent</option>
                <option value="linked_bank">Linked bank</option>
              </select>
            </label>
            <label className="grid gap-2">
              <span className="text-sm text-app-muted">Default order type</span>
              <select
                className="input-shell"
                value={settings.execution.defaultOrderType}
                onChange={(event) =>
                  setLocalSettings((current) =>
                    current
                      ? {
                          ...current,
                          execution: {
                            ...current.execution,
                            defaultOrderType: event.target.value as UserSettings["execution"]["defaultOrderType"]
                          }
                        }
                      : current
                  )
                }
              >
                <option value="limit">Limit</option>
                <option value="market">Market</option>
              </select>
            </label>
            <label className="flex items-center justify-between rounded-[28px] border border-app-line/15 bg-app-panel-alt/40 px-5 py-4 md:col-span-2">
              <span className="text-sm text-app-text">Require trade confirmation</span>
              <input
                type="checkbox"
                className="h-5 w-5 accent-emerald-400"
                checked={settings.execution.requireTradeConfirmation}
                onChange={(event) =>
                  setLocalSettings((current) =>
                    current
                      ? {
                          ...current,
                          execution: {
                            ...current.execution,
                            requireTradeConfirmation: event.target.checked
                          }
                        }
                      : current
                  )
                }
              />
            </label>
          </div>
        </DataCard>
      </div>

      <div className="mt-6">
        <DataCard
          title="South African bank links"
          description="Funding and settlement rails available to the frontend right now."
        >
          <div className="grid gap-3">
            {bankLinks.length === 0 ? (
              <div className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/40 p-5 text-sm text-app-muted">
                No bank links are currently configured.
              </div>
            ) : (
              bankLinks.map((bankLink) => (
                <div
                  key={bankLink.id}
                  className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/40 p-5"
                >
                  <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="font-medium text-app-text">{bankLink.institution}</p>
                      <p className="mt-1 text-sm text-app-muted">{bankLink.description}</p>
                      <p className="mt-2 text-xs uppercase tracking-[0.18em] text-app-muted">
                        {bankLink.capabilities.join(" · ")}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="rounded-full border border-app-line/15 px-3 py-1 text-xs uppercase tracking-[0.18em] text-app-muted">
                        {bankLink.status}
                      </span>
                      <Button
                        size="sm"
                        variant={bankLink.status === "connected" ? "ghost" : "secondary"}
                        onClick={() => {
                          const nextStatus = bankLink.status === "connected" ? "available" : "connected";
                          const next = updateBankLinkStatus(bankLink.id, nextStatus);
                          setBankLinks(next);
                          pushToast({
                            tone: "success",
                            title: `${bankLink.institution} ${nextStatus === "connected" ? "linked" : "unlinked"}`,
                            description: "The local funding route state has been updated."
                          });
                        }}
                      >
                        {bankLink.status === "connected" ? "Disconnect" : "Connect"}
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </DataCard>
      </div>

      <div className="mt-6">
        <DataCard
          title="Backend connectors"
          description="Visible import connectors currently exposed by the backend."
        >
          <div className="grid gap-3">
            {connectors.length === 0 ? (
              <div className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/40 p-5 text-sm text-app-muted">
                No connectors were returned by the backend. The frontend remains ready and falls
                back to local mock layers where needed.
              </div>
            ) : (
              connectors.map((connector) => (
                <div
                  key={connector.id}
                  className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/40 p-5"
                >
                  <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="font-medium text-app-text">{connector.name}</p>
                      <p className="mt-1 text-sm text-app-muted">{connector.description}</p>
                    </div>
                    <span className="rounded-full border border-app-line/15 px-3 py-1 text-xs uppercase tracking-[0.18em] text-app-muted">
                      {connector.transport}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </DataCard>
      </div>
    </div>
  );
}
