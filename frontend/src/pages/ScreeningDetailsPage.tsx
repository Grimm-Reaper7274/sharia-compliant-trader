import { useMemo, useState } from "react";
import {
  ArrowRightLeft,
  BookmarkPlus,
  CircleFadingArrowUp,
  FileSpreadsheet,
  ShieldCheck,
  Sparkles,
  TrendingUp
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/common/Button";
import { ComplianceBadge } from "@/components/common/ComplianceBadge";
import { DataCard } from "@/components/common/DataCard";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { Skeleton } from "@/components/common/Skeleton";
import { ScreeningBreakdownCard } from "@/components/screening/ScreeningBreakdownCard";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatDate, formatPercent } from "@/lib/format";
import { getCheckCategory, getComplianceLabel, getComplianceTone, getScreeningHeadline } from "@/lib/screening";
import { loadRunDetails, loadScreeningWorkspace } from "@/services/appService";
import { upsertWatchlistItem } from "@/services/watchlistService";
import { useToast } from "@/providers/ToastProvider";
import type { ComplianceTone } from "@/types/app";

function getToneHeading(tone: ComplianceTone) {
  switch (tone) {
    case "halal":
      return "HALAL";
    case "doubtful":
      return "DOUBTFUL";
    default:
      return "NON-COMPLIANT";
  }
}

function getReviewStatusLabel(status: string) {
  if (status === "approved") {
    return "Governance approved";
  }

  if (status === "rejected") {
    return "Governance rejected";
  }

  return "Pending governance review";
}

export function ScreeningDetailsPage() {
  const { runId = "" } = useParams();
  const { pushToast } = useToast();
  const [compareRunId, setCompareRunId] = useState("");
  const { data, loading } = useAsyncData(
    async () => {
      const [run, workspace] = await Promise.all([
        loadRunDetails(runId),
        loadScreeningWorkspace()
      ]);

      return {
        run,
        comparisonCandidates: workspace.runs.filter((item) => item.id !== runId)
      };
    },
    [runId]
  );

  const run = data?.run ?? null;
  const compareRun = useMemo(
    () => data?.comparisonCandidates.find((candidate) => candidate.id === compareRunId) ?? null,
    [compareRunId, data?.comparisonCandidates]
  );

  if (loading) {
    return (
      <div className="page-frame space-y-6">
        <Skeleton className="h-40 rounded-[32px]" />
        <div className="grid gap-6 xl:grid-cols-2">
          <Skeleton className="h-96 rounded-[32px]" />
          <Skeleton className="h-96 rounded-[32px]" />
        </div>
      </div>
    );
  }

  if (!run) {
    return (
      <div className="page-frame">
        <EmptyState
          icon={<FileSpreadsheet className="h-8 w-8" />}
          title="Screening run not found"
          description="The requested screening record could not be loaded. Run a new screen or open a recent result from the dashboard."
          action={
            <Link to="/screening">
              <Button>Open screening workspace</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const tone = getComplianceTone(run);
  const businessChecks = getCheckCategory(run.result.checks, "business_activity");
  const ratioChecks = getCheckCategory(run.result.checks, "financial_ratio");

  return (
    <div className="page-frame">
      <PageHeader
        eyebrow="Screening Result"
        title={`${run.input.companyName} (${run.input.symbol})`}
        description="Review the screening rationale, South African operating context, governance posture, and purification burden before moving the issuer into a watchlist or trade workflow."
        actions={
          <>
            <Button
              variant="secondary"
              leadingIcon={<BookmarkPlus className="h-4 w-4" />}
              onClick={() => {
                upsertWatchlistItem({
                  id: `watch-${run.input.symbol.toLowerCase()}`,
                  symbol: run.input.symbol,
                  companyName: run.input.companyName,
                  sector: run.input.sectorClassifications?.[0]?.label ?? "Unassigned sector",
                  thesis: getScreeningHeadline(run),
                  price: 0,
                  changePercent: 0,
                  complianceTone: tone,
                  lastScreenedAt: run.createdAt,
                  nextReviewDate: run.review.nextReviewDate
                });
                pushToast({
                  tone: "success",
                  title: `${run.input.symbol} saved to watchlist`,
                  description: "The issuer is now available in your watchlist workflow."
                });
              }}
            >
              Save to watchlist
            </Button>
            <Link to={`/portfolio?symbol=${encodeURIComponent(run.input.symbol)}`}>
              <Button variant="secondary" leadingIcon={<TrendingUp className="h-4 w-4" />}>
                Open trade desk
              </Button>
            </Link>
            <Link to="/screening">
              <Button leadingIcon={<ShieldCheck className="h-4 w-4" />}>Run another screen</Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <DataCard
          title="Verdict"
          description="Primary compliance outcome and governance confidence."
          icon={<Sparkles className="h-5 w-5" />}
        >
          <div className="rounded-[30px] border border-app-line/15 bg-app-panel-alt/45 p-6">
            <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-app-brand">
                  Current determination
                </p>
                <h2 className="mt-3 font-display text-5xl font-semibold tracking-tight text-app-text">
                  {getToneHeading(tone)}
                </h2>
                <p className="mt-4 max-w-2xl text-sm leading-7 text-app-muted">
                  {getScreeningHeadline(run)}
                </p>
              </div>
              <div className="flex flex-col items-start gap-3">
                <ComplianceBadge tone={tone} />
                <span className="rounded-full border border-app-line/15 px-3 py-1 text-xs uppercase tracking-[0.16em] text-app-muted">
                  {getReviewStatusLabel(run.reviewDecision.status)}
                </span>
              </div>
            </div>
            <div className="mt-6 grid gap-3 md:grid-cols-3">
              <div className="rounded-2xl border border-app-line/15 bg-app-panel/60 p-4">
                <p className="text-sm text-app-muted">As-of date</p>
                <p className="mt-2 font-medium text-app-text">{formatDate(run.input.asOfDate)}</p>
              </div>
              <div className="rounded-2xl border border-app-line/15 bg-app-panel/60 p-4">
                <p className="text-sm text-app-muted">Review due</p>
                <p className="mt-2 font-medium text-app-text">
                  {run.review.reviewDue ? "Due now" : formatDate(run.review.nextReviewDate)}
                </p>
              </div>
              <div className="rounded-2xl border border-app-line/15 bg-app-panel/60 p-4">
                <p className="text-sm text-app-muted">Purification rate</p>
                <p className="mt-2 font-medium text-app-text">
                  {formatPercent(run.result.purificationGuidance.purificationRate)}
                </p>
              </div>
            </div>
          </div>
        </DataCard>

        <DataCard
          title="Why this result?"
          description="The fastest path to a credible explanation for this issuer in the South African market."
          icon={<CircleFadingArrowUp className="h-5 w-5" />}
        >
          <div className="space-y-4">
            <div className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/45 p-5">
              <p className="font-medium text-app-text">South African context</p>
              <p className="mt-2 text-sm leading-7 text-app-muted">
                {run.input.sectorClassifications?.[0]?.label === "Banks"
                  ? "This issuer operates as a conventional South African bank, so it is retained as a benchmark reference rather than an investable halal candidate."
                  : "This issuer is being assessed as part of a JSE-first halal investing workflow, with local filings and rand-denominated portfolio impact in view."}
              </p>
            </div>
            <div className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/45 p-5">
              <p className="font-medium text-app-text">Evidence coverage</p>
              <p className="mt-2 text-sm leading-7 text-app-muted">
                {run.result.sourceCoverage.complete
                  ? "Evidence coverage is complete across business activity and financials."
                  : `Coverage is incomplete. Missing areas: ${run.result.sourceCoverage.missingAreas.join(", ")}.`}
              </p>
            </div>
            <div className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/45 p-5">
              <p className="font-medium text-app-text">Failed checks</p>
              <p className="mt-2 text-sm leading-7 text-app-muted">
                {run.result.failedChecks.length === 0
                  ? "No benchmark checks failed in the current run."
                  : run.result.failedChecks.map((check) => check.label).join(", ")}
              </p>
            </div>
            <div className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/45 p-5">
              <p className="font-medium text-app-text">Governance note</p>
              <p className="mt-2 text-sm leading-7 text-app-muted">
                {run.reviewDecision.notes ?? "No governance note has been recorded yet."}
              </p>
            </div>
          </div>
        </DataCard>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <DataCard
          title="Screening breakdown"
          description="Business activity checks and ratio checks organized into one decision trail."
        >
          <div className="space-y-6">
            <div>
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-app-muted">
                Business activity
              </p>
              <div className="grid gap-3">
                {businessChecks.map((check) => (
                  <ScreeningBreakdownCard
                    key={check.code}
                    label={check.label}
                    description={check.details}
                    actual={check.actual}
                    threshold={check.threshold}
                    operator={check.operator}
                    passed={check.passed}
                  />
                ))}
              </div>
            </div>
            <div>
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-app-muted">
                Financial ratios
              </p>
              <div className="grid gap-3">
                {ratioChecks.map((check) => (
                  <ScreeningBreakdownCard
                    key={check.code}
                    label={check.label}
                    description={check.details}
                    actual={check.actual}
                    threshold={check.threshold}
                    operator={check.operator}
                    passed={check.passed}
                  />
                ))}
              </div>
            </div>
          </div>
        </DataCard>

        <div className="space-y-6">
          <DataCard
            title="Purification considerations"
            description="Useful for downstream distribution planning and investor reporting."
            icon={<TrendingUp className="h-5 w-5" />}
          >
            <div className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/45 p-5">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-app-line/15 bg-app-panel/60 p-4">
                  <p className="text-sm text-app-muted">Required</p>
                  <p className="mt-2 font-medium text-app-text">
                    {run.result.purificationGuidance.required ? "Yes" : "No"}
                  </p>
                </div>
                <div className="rounded-2xl border border-app-line/15 bg-app-panel/60 p-4">
                  <p className="text-sm text-app-muted">Estimated rate</p>
                  <p className="mt-2 font-medium text-app-text">
                    {formatPercent(run.result.purificationGuidance.purificationRate)}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-7 text-app-muted">
                {run.result.purificationGuidance.notes}
              </p>
            </div>
          </DataCard>

          <DataCard
          title="Compare with another stock"
          description="Line up the current verdict against another screened South African issuer."
          icon={<ArrowRightLeft className="h-5 w-5" />}
        >
            <label className="grid gap-2">
              <span className="text-sm text-app-muted">Comparison issuer</span>
              <select
                className="input-shell"
                value={compareRunId}
                onChange={(event) => setCompareRunId(event.target.value)}
              >
                <option value="">Select another screened issuer</option>
                {data?.comparisonCandidates.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.input.symbol} · {candidate.input.companyName}
                  </option>
                ))}
              </select>
            </label>

            {compareRun ? (
              <div className="mt-5 grid gap-3">
                {[run, compareRun].map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/40 p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium text-app-text">{item.input.symbol}</p>
                        <p className="mt-1 text-sm text-app-muted">{item.input.companyName}</p>
                      </div>
                      <ComplianceBadge tone={getComplianceTone(item)} size="sm" />
                    </div>
                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      <div className="rounded-2xl border border-app-line/15 bg-app-panel/60 p-4">
                        <p className="text-sm text-app-muted">Debt</p>
                        <p className="mt-2 text-app-text">
                          {formatPercent(item.result.ratios.debtToAssets)}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-app-line/15 bg-app-panel/60 p-4">
                        <p className="text-sm text-app-muted">Impure income</p>
                        <p className="mt-2 text-app-text">
                          {formatPercent(item.result.ratios.nonCompliantIncomeToRevenue)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </DataCard>
        </div>
      </div>
    </div>
  );
}
