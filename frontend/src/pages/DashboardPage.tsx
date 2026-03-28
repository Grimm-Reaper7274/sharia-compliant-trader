import {
  ArrowRight,
  BookOpenCheck,
  BriefcaseBusiness,
  Clock3,
  Landmark,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  WalletCards
} from "lucide-react";
import { Link } from "react-router-dom";
import { ChartCard } from "@/components/charts/ChartCard";
import { DonutChart } from "@/components/charts/DonutChart";
import { LineChart } from "@/components/charts/LineChart";
import { Button } from "@/components/common/Button";
import { ComplianceBadge } from "@/components/common/ComplianceBadge";
import { DataCard } from "@/components/common/DataCard";
import { PageHeader } from "@/components/common/PageHeader";
import { Skeleton } from "@/components/common/Skeleton";
import { StatCard } from "@/components/common/StatCard";
import { InteractiveTable, type TableColumn } from "@/components/tables/InteractiveTable";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatCompactDateTime, formatDate, formatPercent } from "@/lib/format";
import { getComplianceTone } from "@/lib/screening";
import { loadDashboardData } from "@/services/appService";
import type { ScreeningRunRecord } from "@/types/shariah";

function buildTrendData(runs: ScreeningRunRecord[]) {
  return [...runs]
    .slice(0, 5)
    .reverse()
    .map((run) => ({
      label: run.input.symbol,
      value: Math.max(1, 100 - run.result.failedChecks.length * 22)
    }));
}

export function DashboardPage() {
  const { data, loading } = useAsyncData(() => loadDashboardData(), []);

  const currentRuns = data?.runs.filter((run) => run.reviewStatus === "current") ?? [];
  const compliantCount = currentRuns.filter((run) => getComplianceTone(run) === "halal").length;
  const doubtfulCount = currentRuns.filter((run) => getComplianceTone(run) === "doubtful").length;
  const rejectedCount = currentRuns.filter(
    (run) => getComplianceTone(run) === "non_compliant"
  ).length;
  const pendingReviews = currentRuns.filter((run) => run.reviewDecision.status === "pending").length;
  const recentRuns = currentRuns.slice(0, 6);

  const columns: TableColumn<ScreeningRunRecord>[] = [
    {
      key: "symbol",
      header: "Issuer",
      sortAccessor: (run) => run.input.symbol,
      render: (run) => (
        <div>
          <p className="font-medium text-app-text">{run.input.symbol}</p>
          <p className="text-sm text-app-muted">{run.input.companyName}</p>
        </div>
      )
    },
    {
      key: "status",
      header: "Status",
      render: (run) => <ComplianceBadge tone={getComplianceTone(run)} size="sm" />
    },
    {
      key: "purification",
      header: "Purification",
      sortAccessor: (run) => run.result.purificationGuidance.purificationRate,
      render: (run) => (
        <span className="text-sm text-app-text">
          {formatPercent(run.result.purificationGuidance.purificationRate)}
        </span>
      )
    },
    {
      key: "review",
      header: "Review",
      sortAccessor: (run) => run.review.nextReviewDate,
      render: (run) => (
        <div>
          <p className="text-sm text-app-text">{run.review.reviewState}</p>
          <p className="text-xs text-app-muted">{formatDate(run.review.nextReviewDate)}</p>
        </div>
      )
    },
    {
      key: "createdAt",
      header: "Last screened",
      sortAccessor: (run) => run.createdAt,
      render: (run) => (
        <div className="text-sm text-app-muted">{formatCompactDateTime(run.createdAt)}</div>
      )
    },
    {
      key: "view",
      header: "Open",
      render: (run) => (
        <Link
          to={`/screening/${run.id}`}
          className="text-sm font-medium text-app-brand transition hover:text-app-brandAlt"
        >
          View details
        </Link>
      )
    }
  ];

  return (
    <div className="page-frame">
      <PageHeader
        eyebrow="Dashboard"
        title="A South African halal trading control surface for screening, funding, and execution."
        description="Track live JSE compliance posture, SARB-aware macro context, linked bank rails, trade staging, and the current screening queue from one premium workspace."
        actions={
          <>
            <Link to="/screening">
              <Button leadingIcon={<ShieldCheck className="h-4 w-4" />}>New JSE screen</Button>
            </Link>
            <Link to="/portfolio">
              <Button variant="secondary" leadingIcon={<BriefcaseBusiness className="h-4 w-4" />}>
                Open trade desk
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-[170px] rounded-[28px]" />
          ))
        ) : (
          <>
            <StatCard
              label="South African universe"
              value={String(currentRuns.length)}
              delta={`${data?.bankLinks.filter((bankLink) => bankLink.status === "connected").length ?? 0} connected rails`}
              tone="positive"
              helper="Tracked JSE and benchmark names"
              icon={<ShieldCheck className="h-5 w-5" />}
            />
            <StatCard
              label="Halal candidates"
              value={String(compliantCount)}
              delta={`${formatPercent(compliantCount / Math.max(currentRuns.length, 1), 0)} share`}
              tone="positive"
              helper="Approved local core"
              icon={<ShieldCheck className="h-5 w-5" />}
            />
            <StatCard
              label="Bank benchmarks"
              value={String(rejectedCount)}
              delta={`${data?.tradeTickets.length ?? 0} staged orders`}
              tone="neutral"
              helper="Context, not investable"
              icon={<Landmark className="h-5 w-5" />}
            />
            <StatCard
              label="Pending review"
              value={String(pendingReviews)}
              delta={`${data?.jobs.length ?? 0} queue jobs`}
              tone="neutral"
              helper="Awaiting analyst or scholar review"
              icon={<Clock3 className="h-5 w-5" />}
            />
          </>
        )}
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {(data?.macroIndicators ?? []).map((indicator) => (
          <div key={indicator.id} className="soft-panel depth-panel hover-lift p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm text-app-muted">{indicator.label}</p>
                <p className="mt-3 font-display text-3xl font-semibold text-app-text">
                  {indicator.value}
                </p>
              </div>
              <span className="rounded-full border border-app-line/15 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-app-muted">
                {indicator.source}
              </span>
            </div>
            <p className="mt-4 text-sm leading-6 text-app-muted">{indicator.context}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <ChartCard
          title="JSE screening velocity"
          description="A quick read on recent South African screening throughput and decision confidence."
        >
          {loading ? (
            <Skeleton className="h-72 rounded-3xl" />
          ) : (
            <LineChart data={buildTrendData(currentRuns)} />
          )}
        </ChartCard>

        <ChartCard
          title="South African compliance overview"
          description="Current active universe split between halal candidates, review names, and bank benchmarks."
        >
          {loading ? (
            <Skeleton className="h-72 rounded-3xl" />
          ) : (
            <DonutChart
              centerLabel="Active universe"
              centerValue={String(currentRuns.length)}
              segments={[
                {
                  label: "Halal",
                  value: compliantCount,
                  color: "rgb(74,222,128)"
                },
                {
                  label: "Doubtful",
                  value: doubtfulCount,
                  color: "rgb(251,191,36)"
                },
                {
                  label: "Non-compliant",
                  value: rejectedCount,
                  color: "rgb(248,113,113)"
                }
              ]}
            />
          )}
        </ChartCard>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <DataCard
          title="Recent screenings"
          description="Latest active runs with quick access into the full breakdown."
          action={
            <Link to="/screening">
               <Button variant="ghost" trailingIcon={<ArrowRight className="h-4 w-4" />}>
                 Open JSE screening
               </Button>
            </Link>
          }
        >
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-14 rounded-2xl" />
              <Skeleton className="h-14 rounded-2xl" />
              <Skeleton className="h-14 rounded-2xl" />
            </div>
          ) : (
            <InteractiveTable rows={recentRuns} columns={columns} rowKey={(run) => run.id} />
          )}
        </DataCard>

        <DataCard
          title="Quick actions"
          description="The next high-leverage moves across screening, funding, and execution."
        >
          <div className="grid gap-3">
            <Link
              to="/screening"
              className="rounded-3xl border border-app-line/15 bg-app-panel-alt/40 p-4 transition hover:border-app-brand/25 hover:bg-app-panel-alt/60"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                   <p className="font-medium text-app-text">Run a new JSE issuer screen</p>
                   <p className="mt-2 text-sm leading-6 text-app-muted">
                     Capture South African evidence, financial ratios, and prohibited exposure in one flow.
                   </p>
                </div>
                <ArrowRight className="h-4 w-4 text-app-brand" />
              </div>
            </Link>
            <Link
              to="/portfolio"
              className="rounded-3xl border border-app-line/15 bg-app-panel-alt/40 p-4 transition hover:border-app-brand/25 hover:bg-app-panel-alt/60"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                   <p className="font-medium text-app-text">Stage an independent trade</p>
                   <p className="mt-2 text-sm leading-6 text-app-muted">
                     Use the portfolio desk to fund a JSE order through linked banks or a self-directed route.
                   </p>
                </div>
                <ArrowRight className="h-4 w-4 text-app-brand" />
              </div>
            </Link>
            <Link
               to="/settings"
               className="rounded-3xl border border-app-line/15 bg-app-panel-alt/40 p-4 transition hover:border-app-brand/25 hover:bg-app-panel-alt/60"
             >
              <div className="flex items-start justify-between gap-3">
                <div>
                   <p className="font-medium text-app-text">Manage bank links</p>
                   <p className="mt-2 text-sm leading-6 text-app-muted">
                     Connect or benchmark South African banks and control settlement routes.
                   </p>
                </div>
                <ArrowRight className="h-4 w-4 text-app-brand" />
              </div>
            </Link>
          </div>
        </DataCard>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <DataCard
          title="South African screening lens"
          description="Ruleset scope and governance posture pulled into one readable local operating summary."
          icon={<BookOpenCheck className="h-5 w-5" />}
        >
          {loading ? (
            <Skeleton className="h-64 rounded-3xl" />
          ) : (
            <div className="space-y-4">
              {data?.ruleset.screeningAreas.map((area) => (
                <div
                  key={area.id}
                  className="rounded-3xl border border-app-line/15 bg-app-panel-alt/40 px-4 py-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium capitalize text-app-text">
                        {area.id.replace(/-/g, " ")}
                      </p>
                      <p className="mt-2 text-sm leading-6 text-app-muted">
                        {area.description}
                      </p>
                    </div>
                    <span className="rounded-full border border-app-brand/20 bg-app-brand/10 px-3 py-1 text-xs uppercase tracking-[0.16em] text-app-brand">
                      {area.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DataCard>

        <DataCard
          title="Linked banks and execution lanes"
          description="Funding routes and benchmarked banks available to the frontend."
          icon={<WalletCards className="h-5 w-5" />}
        >
          {loading ? (
            <div className="grid gap-3">
              <Skeleton className="h-28 rounded-3xl" />
              <Skeleton className="h-28 rounded-3xl" />
            </div>
          ) : (
            <div className="grid gap-3">
              {data?.bankLinks.map((bankLink) => (
                <div
                  key={bankLink.id}
                  className="rounded-3xl border border-app-line/15 bg-app-panel-alt/40 p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-app-text">{bankLink.institution}</p>
                      <p className="mt-2 text-sm leading-6 text-app-muted">
                        {bankLink.description}
                      </p>
                      <p className="mt-3 text-xs uppercase tracking-[0.18em] text-app-muted">
                        {bankLink.capabilities.join(" · ")}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-app-line/15 bg-app-panel/60 px-3 py-2 text-right">
                      <p className="text-[11px] uppercase tracking-[0.18em] text-app-muted">
                        Route
                      </p>
                      <p className="mt-1 font-display text-xl font-semibold text-app-text">
                        {bankLink.status}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DataCard>
      </div>
    </div>
  );
}
