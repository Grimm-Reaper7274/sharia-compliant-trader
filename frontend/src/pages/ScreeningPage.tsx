import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CandlestickChart,
  FileCheck2,
  Flame,
  ShieldCheck,
  WandSparkles
} from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/common/Button";
import { ComplianceBadge } from "@/components/common/ComplianceBadge";
import { DataCard } from "@/components/common/DataCard";
import { FilterPanel } from "@/components/common/FilterPanel";
import { PageHeader } from "@/components/common/PageHeader";
import { SearchBar } from "@/components/common/SearchBar";
import { Skeleton } from "@/components/common/Skeleton";
import { StockCard } from "@/components/screening/StockCard";
import { ScreeningBreakdownCard } from "@/components/screening/ScreeningBreakdownCard";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatPercent } from "@/lib/format";
import { getComplianceTone } from "@/lib/screening";
import { createScreeningRun, loadScreeningWorkspace, previewScreening } from "@/services/appService";
import { useToast } from "@/providers/ToastProvider";
import type { ComplianceTone } from "@/types/app";
import type {
  ProhibitedActivityCategoryId,
  SecurityScreeningInput
} from "@/types/shariah";

type RatioDraftKey =
  | "debtRatio"
  | "cashRatio"
  | "liquidRatio"
  | "nonCompliantIncomeRatio";

interface ScreeningDraft {
  symbol: string;
  companyName: string;
  asOfDate: string;
  primaryBusinessActivity: string;
  sectorLabel: string;
  sourceProvider: string;
  documentName: string;
  reference: string;
  totalAssets: number;
  totalRevenue: number;
  debtRatio: number;
  cashRatio: number;
  liquidRatio: number;
  nonCompliantIncomeRatio: number;
  exposures: Record<ProhibitedActivityCategoryId, number>;
}

const defaultExposures: Record<ProhibitedActivityCategoryId, number> = {
  conventional_finance: 0,
  alcohol_and_intoxicants: 0,
  pork_and_non_halal_food: 0,
  entertainment: 0,
  tobacco: 0,
  weapons_and_defence: 0
};

function buildDefaultDraft(sourceProvider = "JSE SENS / annual report"): ScreeningDraft {
  return {
    symbol: "",
    companyName: "",
    asOfDate: new Date().toISOString().slice(0, 10),
    primaryBusinessActivity: "",
    sectorLabel: "JSE primary sector",
    sourceProvider,
    documentName: "JSE annual or interim report",
    reference: "SENS release, segment review, and finance note verification.",
    totalAssets: 100000,
    totalRevenue: 50000,
    debtRatio: 22,
    cashRatio: 14,
    liquidRatio: 28,
    nonCompliantIncomeRatio: 1,
    exposures: { ...defaultExposures }
  };
}

function createDraftFromSymbol(
  symbol: string,
  sourceProvider: string,
  seed?: {
    symbol: string;
    companyName: string;
    sector: string;
  }
) {
  const draft = buildDefaultDraft(sourceProvider);

  return {
    ...draft,
    symbol: symbol.toUpperCase(),
    companyName: seed?.companyName ?? symbol.toUpperCase(),
    sectorLabel: seed?.sector ?? draft.sectorLabel,
    primaryBusinessActivity:
      seed?.sector === "Consumer Staples"
        ? "Food retail and wholesale distribution across Southern Africa"
        : seed?.sector === "Telecommunications"
          ? "Telecommunications networks, enterprise connectivity, and fintech rails"
          : seed?.sector === "Banks"
            ? "Conventional banking, lending, deposits, and treasury services"
            : seed?.sector === "Retail Pharmacy"
              ? "Retail pharmacy, health, and personal care distribution"
              : "JSE-listed operating business"
  };
}

function validateDraft(draft: ScreeningDraft) {
  const issues: string[] = [];

  if (!draft.symbol.trim()) issues.push("Ticker is required.");
  if (!draft.companyName.trim()) issues.push("Company name is required.");
  if (!draft.primaryBusinessActivity.trim()) issues.push("Business activity is required.");
  if (!draft.sourceProvider.trim()) issues.push("Source provider is required.");
  if (!draft.documentName.trim()) issues.push("Document name is required.");
  if (!draft.reference.trim()) issues.push("Reference notes are required.");
  if (draft.totalAssets <= 0) issues.push("Total assets must be positive.");
  if (draft.totalRevenue <= 0) issues.push("Total revenue must be positive.");
  if (draft.cashRatio > draft.liquidRatio) {
    issues.push("Receivables plus cash ratio must be at least the cash ratio.");
  }

  [draft.debtRatio, draft.cashRatio, draft.liquidRatio, draft.nonCompliantIncomeRatio].forEach(
    (value) => {
      if (value < 0 || value > 100) {
        issues.push("All ratios must stay between 0 and 100.");
      }
    }
  );

  return issues;
}

function buildInput(draft: ScreeningDraft): SecurityScreeningInput {
  const totalDebt = draft.totalAssets * (draft.debtRatio / 100);
  const cashAndInterestBearingItems = draft.totalAssets * (draft.cashRatio / 100);
  const liquidTarget = draft.totalAssets * (draft.liquidRatio / 100);
  const accountsReceivable = Math.max(0, liquidTarget - cashAndInterestBearingItems);
  const nonCompliantIncome = draft.totalRevenue * (draft.nonCompliantIncomeRatio / 100);

  return {
    symbol: draft.symbol.trim().toUpperCase(),
    companyName: draft.companyName.trim(),
    asOfDate: draft.asOfDate,
    primaryBusinessActivity: draft.primaryBusinessActivity.trim(),
    dataSources: [
      {
        sourceType: "company_filing",
        provider: draft.sourceProvider.trim(),
        documentName: draft.documentName.trim(),
        asOfDate: draft.asOfDate,
        reference: draft.reference.trim(),
        covers: ["business_activity", "financials"]
      }
    ],
    sectorClassifications: [
      {
        scheme: "custom_sector",
        code: draft.sectorLabel.toLowerCase().replace(/\s+/g, "_"),
        label: draft.sectorLabel.trim(),
        isPrimary: true
      }
    ],
    revenueSegments: [
      {
        name: "Core issuer operations",
        businessActivity: draft.primaryBusinessActivity.trim(),
        revenueShare: 0.94
      }
    ],
    prohibitedBusinessActivities: Object.entries(draft.exposures)
      .filter(([, value]) => value > 0)
      .map(([category, value]) => ({
        category: category as ProhibitedActivityCategoryId,
        revenueShare: value / 100
      })),
    financials: {
      totalAssets: draft.totalAssets,
      totalDebt,
      cashAndInterestBearingItems,
      accountsReceivable,
      totalRevenue: draft.totalRevenue,
      nonCompliantIncome
    }
  };
}

function getRatioTone(currentValue: number, threshold: number): ComplianceTone {
  if (currentValue > threshold) {
    return "non_compliant";
  }

  if (currentValue > threshold * 0.82) {
    return "doubtful";
  }

  return "halal";
}

export function ScreeningPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const symbolQuery = searchParams.get("symbol") ?? "";
  const { pushToast } = useToast();
  const { data, loading } = useAsyncData(() => loadScreeningWorkspace(), []);
  const [searchValue, setSearchValue] = useState(symbolQuery);
  const [submitting, setSubmitting] = useState(false);
  const [draft, setDraft] = useState<ScreeningDraft>(() => buildDefaultDraft());

  useEffect(() => {
    if (!data) {
      return;
    }

    const seed = data.trendingSymbols.find((item) => item.symbol === symbolQuery.toUpperCase());
    const latest = data.runs.find((run) => run.input.symbol === symbolQuery.toUpperCase());

    if (seed || latest) {
      setDraft(
        latest
          ? {
              ...buildDefaultDraft(data.settings.screening.defaultSourceProvider),
              symbol: latest.input.symbol,
              companyName: latest.input.companyName,
              asOfDate: latest.input.asOfDate,
              primaryBusinessActivity: latest.input.primaryBusinessActivity,
              sectorLabel: latest.input.sectorClassifications?.[0]?.label ?? "Application Software",
              sourceProvider: latest.input.dataSources[0]?.provider ?? data.settings.screening.defaultSourceProvider,
              documentName: latest.input.dataSources[0]?.documentName ?? "Issuer Annual Report",
              reference: latest.input.dataSources[0]?.reference ?? "Imported from latest run.",
              totalAssets: latest.input.financials.totalAssets,
              totalRevenue: latest.input.financials.totalRevenue,
              debtRatio: latest.result.ratios.debtToAssets * 100,
              cashRatio: latest.result.ratios.cashAndInterestBearingToAssets * 100,
              liquidRatio: latest.result.ratios.receivablesPlusCashToAssets * 100,
              nonCompliantIncomeRatio:
                latest.result.ratios.nonCompliantIncomeToRevenue * 100,
              exposures: {
                ...defaultExposures,
                ...Object.fromEntries(
                  latest.input.prohibitedBusinessActivities.map((item) => [
                    item.category,
                    item.revenueShare * 100
                  ])
                )
              }
            }
          : createDraftFromSymbol(
              symbolQuery,
              data.settings.screening.defaultSourceProvider,
              seed
            )
      );
      setSearchValue(symbolQuery);
    } else {
      setDraft(buildDefaultDraft(data.settings.screening.defaultSourceProvider));
    }
  }, [data, symbolQuery]);

  const validationIssues = validateDraft(draft);
  const previewInput = useMemo(() => {
    if (validationIssues.length > 0) {
      return null;
    }

    return buildInput(draft);
  }, [draft, validationIssues]);

  const preview = useMemo(
    () => (previewInput ? previewScreening(previewInput) : null),
    [previewInput]
  );

  async function handleSubmit() {
    if (!previewInput) {
      pushToast({
        tone: "warning",
        title: "Screening input needs attention",
        description: validationIssues[0] ?? "Complete the required fields first."
      });
      return;
    }

    setSubmitting(true);
    try {
      const result = await createScreeningRun(previewInput);
      pushToast({
        tone: result.source === "api" ? "success" : "info",
        title: `${result.run.input.symbol} screened successfully`,
        description:
          result.source === "api"
            ? "Live backend result stored and ready for review."
            : "Backend was unavailable, so a local deterministic result was generated."
      });
      navigate(`/screening/${result.run.id}`);
    } finally {
      setSubmitting(false);
    }
  }

  const ratioCards = preview
    ? [
        {
          key: "debtRatio" as const,
          label: "Debt ratio",
          value: preview.ratios.debtToAssets,
          threshold: data?.ruleset.financialRatioThresholds.debtToAssets ?? 0.3333
        },
        {
          key: "cashRatio" as const,
          label: "Interest-bearing assets",
          value: preview.ratios.cashAndInterestBearingToAssets,
          threshold: data?.ruleset.financialRatioThresholds.cashAndInterestBearingToAssets ?? 0.3333
        },
        {
          key: "liquidRatio" as const,
          label: "Liquid receivables mix",
          value: preview.ratios.receivablesPlusCashToAssets,
          threshold: data?.ruleset.financialRatioThresholds.receivablesPlusCashToAssets ?? 0.5
        },
        {
          key: "nonCompliantIncomeRatio" as const,
          label: "Impure income",
          value: preview.ratios.nonCompliantIncomeToRevenue,
          threshold: data?.ruleset.financialRatioThresholds.nonCompliantIncomeToRevenue ?? 0.05
        }
      ]
    : [];

  return (
    <div className="page-frame">
      <PageHeader
        eyebrow="Stock Screening"
        title="Screen a JSE issuer with evidence-backed South African inputs."
        description="Capture local sector evidence, ratio assumptions, and prohibited revenue exposure in one disciplined flow. The form produces a live preview before it reaches the backend."
        actions={
          <Button
            onClick={handleSubmit}
            disabled={submitting}
            leadingIcon={<ShieldCheck className="h-4 w-4" />}
            trailingIcon={<ArrowRight className="h-4 w-4" />}
          >
            {submitting ? "Submitting..." : "Run screen"}
          </Button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-6">
          <FilterPanel
            title="Issuer finder"
            description="Search a JSE ticker, load a recent run, or start from a South African template."
          >
            <SearchBar
              value={searchValue}
              onChange={setSearchValue}
               placeholder="Search CLS, SHP, MTN, SBK..."
              onSubmit={() => {
                const seed = data?.trendingSymbols.find(
                  (item) =>
                    item.symbol.toLowerCase() === searchValue.toLowerCase() ||
                    item.companyName.toLowerCase().includes(searchValue.toLowerCase())
                );

                setDraft(
                  createDraftFromSymbol(
                    searchValue,
                    data?.settings.screening.defaultSourceProvider ?? "JSE SENS / annual report",
                    seed
                  )
                );
              }}
            />

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {loading
                ? Array.from({ length: 2 }).map((_, index) => (
                    <Skeleton key={index} className="h-40 rounded-3xl" />
                  ))
                : data?.trendingSymbols.slice(0, 2).map((symbol) => (
                    <StockCard
                      key={symbol.symbol}
                      {...symbol}
                      action={
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            setDraft(
                              createDraftFromSymbol(
                                symbol.symbol,
                                data.settings.screening.defaultSourceProvider,
                                symbol
                              )
                            )
                          }
                        >
                          Load template
                        </Button>
                      }
                    />
                  ))}
            </div>
          </FilterPanel>

          <FilterPanel
            title="Issuer profile"
            description="These fields define the local issuer identity and the primary business lens for the screen."
          >
            <div className="grid gap-4 md:grid-cols-2">
              <label className="grid gap-2">
                <span className="text-sm text-app-muted">Ticker</span>
                <input
                  className="input-shell"
                  value={draft.symbol}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, symbol: event.target.value.toUpperCase() }))
                  }
                />
              </label>
              <label className="grid gap-2">
                <span className="text-sm text-app-muted">Company name</span>
                <input
                  className="input-shell"
                  value={draft.companyName}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, companyName: event.target.value }))
                  }
                />
              </label>
              <label className="grid gap-2">
                <span className="text-sm text-app-muted">As-of date</span>
                <input
                  type="date"
                  className="input-shell"
                  value={draft.asOfDate}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, asOfDate: event.target.value }))
                  }
                />
              </label>
              <label className="grid gap-2">
                <span className="text-sm text-app-muted">Sector</span>
                <input
                  className="input-shell"
                  value={draft.sectorLabel}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, sectorLabel: event.target.value }))
                  }
                />
              </label>
              <label className="grid gap-2 md:col-span-2">
                <span className="text-sm text-app-muted">Primary business activity</span>
                <input
                  className="input-shell"
                  value={draft.primaryBusinessActivity}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      primaryBusinessActivity: event.target.value
                    }))
                  }
                />
              </label>
            </div>
          </FilterPanel>

          <FilterPanel
            title="Evidence and provenance"
            description="The backend expects evidence coverage from local filings for both business activity and financials."
          >
            <div className="grid gap-4 md:grid-cols-2">
              <label className="grid gap-2">
                <span className="text-sm text-app-muted">Source provider</span>
                <input
                  className="input-shell"
                  value={draft.sourceProvider}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, sourceProvider: event.target.value }))
                  }
                />
              </label>
              <label className="grid gap-2">
                <span className="text-sm text-app-muted">Document name</span>
                <input
                  className="input-shell"
                  value={draft.documentName}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, documentName: event.target.value }))
                  }
                />
              </label>
              <label className="grid gap-2 md:col-span-2">
                <span className="text-sm text-app-muted">Reference notes</span>
                <textarea
                  className="min-h-[120px] w-full rounded-3xl border border-app-line/20 bg-app-panel/60 px-4 py-3 text-sm text-app-text outline-none transition placeholder:text-app-muted/70 focus:border-app-brand/60 focus:bg-app-panel-alt/70"
                  value={draft.reference}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, reference: event.target.value }))
                  }
                />
              </label>
            </div>
          </FilterPanel>

          <FilterPanel
            title="Financial ratio inputs"
            description="Use direct ratio assumptions and let the app derive a backend-compatible payload for JSE screening."
          >
            <div className="mb-5 grid gap-4 md:grid-cols-2">
              <label className="grid gap-2">
                <span className="text-sm text-app-muted">Total assets</span>
                <input
                  type="number"
                  className="input-shell"
                  value={draft.totalAssets}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      totalAssets: Number(event.target.value)
                    }))
                  }
                />
              </label>
              <label className="grid gap-2">
                <span className="text-sm text-app-muted">Total revenue</span>
                <input
                  type="number"
                  className="input-shell"
                  value={draft.totalRevenue}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      totalRevenue: Number(event.target.value)
                    }))
                  }
                />
              </label>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {[
                {
                  key: "debtRatio" as RatioDraftKey,
                  label: "Debt ratio",
                  description: "Debt to assets"
                },
                {
                  key: "cashRatio" as RatioDraftKey,
                  label: "Interest-bearing assets ratio",
                  description: "Cash and interest-bearing items to assets"
                },
                {
                  key: "liquidRatio" as RatioDraftKey,
                  label: "Receivables + cash ratio",
                  description: "Receivables plus cash to assets"
                },
                {
                  key: "nonCompliantIncomeRatio" as RatioDraftKey,
                  label: "Non-compliant income %",
                  description: "Impure income to revenue"
                }
              ].map((card) => {
                const value = draft[card.key];
                const previewCard = ratioCards.find((item) => item.key === card.key);
                const tone = previewCard
                  ? getRatioTone(previewCard.value, previewCard.threshold)
                  : "doubtful";

                return (
                  <div
                    key={card.key}
                    className={`rounded-[28px] border p-5 ${
                      tone === "halal"
                        ? "border-app-success/20 bg-app-success/8"
                        : tone === "doubtful"
                          ? "border-app-warning/20 bg-app-warning/8"
                          : "border-app-danger/20 bg-app-danger/8"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-app-text">{card.label}</p>
                        <p className="mt-1 text-sm text-app-muted">{card.description}</p>
                      </div>
                      <ComplianceBadge tone={tone} size="sm" />
                    </div>
                    <div className="mt-4 flex items-end gap-3">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={0.1}
                        className="input-shell"
                        value={value}
                        onChange={(event) =>
                          setDraft((current) => ({
                            ...current,
                            [card.key]: Number(event.target.value)
                          }))
                        }
                      />
                      <span className="pb-3 text-sm text-app-muted">%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </FilterPanel>

          <FilterPanel
            title="Prohibited revenue exposure"
            description="Capture estimated revenue exposure for each sensitive activity bucket."
          >
            <div className="grid gap-4 md:grid-cols-2">
              {Object.entries(draft.exposures).map(([key, value]) => {
                const exposureKey = key as ProhibitedActivityCategoryId;

                return (
                  <label
                    key={key}
                    className="grid gap-2 rounded-[28px] border border-app-line/15 bg-app-panel-alt/35 p-4"
                  >
                    <span className="text-sm capitalize text-app-text">
                      {key.replace(/_/g, " ")}
                    </span>
                    <div className="flex items-end gap-3">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={0.1}
                        className="input-shell"
                        value={value}
                        onChange={(event) =>
                          setDraft((current) => ({
                            ...current,
                            exposures: {
                              ...current.exposures,
                              [exposureKey]: Number(event.target.value)
                            }
                          }))
                        }
                      />
                      <span className="pb-3 text-sm text-app-muted">%</span>
                    </div>
                  </label>
                );
              })}
            </div>
          </FilterPanel>
        </div>

        <div className="space-y-6">
          <DataCard
            title="Live screening preview"
            description="This preview is recalculated from the same payload structure used by the backend."
            icon={<WandSparkles className="h-5 w-5" />}
          >
            {preview ? (
              <div className="space-y-5">
                <div className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/45 p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                       <p className="text-xs uppercase tracking-[0.18em] text-app-muted">
                         Current JSE preview
                       </p>
                      <p className="mt-3 font-display text-3xl font-semibold text-app-text">
                        {draft.symbol || "Unassigned"}
                      </p>
                      <p className="mt-2 text-sm leading-7 text-app-muted">
                        {preview.primaryBusinessActivity}
                      </p>
                    </div>
                    <ComplianceBadge
                      tone={getComplianceTone({
                        id: "preview",
                        createdAt: new Date().toISOString(),
                        input: previewInput!,
                        result: preview,
                        review: {
                          cadence: "quarterly",
                          asOfDate: draft.asOfDate,
                          nextReviewDate: draft.asOfDate,
                          reviewState: "scheduled",
                          reviewDue: false,
                          daysUntilReviewDate: 90
                        },
                        reviewDecision: {
                          status: "pending"
                        },
                        reviewDecisionHistory: [],
                        reviewStatus: "current"
                      })}
                    />
                  </div>
                  <div className="mt-5 grid gap-3 md:grid-cols-2">
                    <div className="rounded-2xl border border-app-line/15 bg-app-panel/60 p-4">
                      <p className="text-sm text-app-muted">Benchmark</p>
                      <p className="mt-2 font-medium text-app-text">{preview.benchmark}</p>
                    </div>
                    <div className="rounded-2xl border border-app-line/15 bg-app-panel/60 p-4">
                      <p className="text-sm text-app-muted">Purification rate</p>
                      <p className="mt-2 font-medium text-app-text">
                        {formatPercent(preview.purificationGuidance.purificationRate)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3">
                  {preview.checks.slice(0, 4).map((check) => (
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
            ) : (
              <div className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/30 p-5">
                <p className="font-medium text-app-text">Input validation</p>
                <ul className="mt-3 space-y-2 text-sm text-app-muted">
                  {validationIssues.map((issue) => (
                    <li key={issue}>• {issue}</li>
                  ))}
                </ul>
              </div>
            )}
          </DataCard>

          <DataCard
            title="Linked bank and benchmark routes"
            description="Available South African bank links and funding lanes for downstream execution."
            icon={<ShieldCheck className="h-5 w-5" />}
          >
            <div className="space-y-3">
              {(data?.bankLinks ?? []).map((bankLink) => (
                <div
                  key={bankLink.id}
                  className="rounded-3xl border border-app-line/15 bg-app-panel-alt/35 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-app-text">{bankLink.institution}</p>
                      <p className="mt-1 text-sm text-app-muted">{bankLink.description}</p>
                    </div>
                    <span className="rounded-full border border-app-line/15 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-app-muted">
                      {bankLink.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </DataCard>

          <DataCard
            title="Recent searches"
            description="Jump back into previously screened South African issuers."
            icon={<FileCheck2 className="h-5 w-5" />}
          >
            <div className="space-y-3">
              {loading
                ? Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 rounded-3xl" />
                  ))
                : data?.runs.slice(0, 4).map((run) => (
                    <Link
                      key={run.id}
                      to={`/screening/${run.id}`}
                      className="block rounded-3xl border border-app-line/15 bg-app-panel-alt/35 p-4 transition hover:border-app-brand/20 hover:bg-app-panel-alt/55"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium text-app-text">{run.input.symbol}</p>
                          <p className="mt-1 text-sm text-app-muted">{run.input.companyName}</p>
                        </div>
                        <ComplianceBadge tone={getComplianceTone(run)} size="sm" />
                      </div>
                    </Link>
                  ))}
            </div>
          </DataCard>

          <DataCard
            title="Trending symbols"
            description="JSE templates for fast exploration, including benchmark bank names."
            icon={<CandlestickChart className="h-5 w-5" />}
          >
            <div className="space-y-4">
              {loading
                ? Array.from({ length: 2 }).map((_, index) => (
                    <Skeleton key={index} className="h-40 rounded-3xl" />
                  ))
                : data?.trendingSymbols.map((symbol) => (
                    <StockCard
                      key={symbol.symbol}
                      {...symbol}
                      action={
                        <Button
                          variant="secondary"
                          size="sm"
                          leadingIcon={<Flame className="h-4 w-4" />}
                          onClick={() =>
                            setDraft(
                              createDraftFromSymbol(
                                symbol.symbol,
                                data.settings.screening.defaultSourceProvider,
                                symbol
                              )
                            )
                          }
                        >
                          Use symbol
                        </Button>
                      }
                    />
                  ))}
            </div>
          </DataCard>
        </div>
      </div>

      <div className="mt-6 rounded-[28px] border border-app-line/15 bg-app-panel-alt/35 px-5 py-4 text-sm text-app-muted">
        This form writes cleanly to <span className="font-medium text-app-text">http://127.0.0.1:3000</span>. If that backend is unavailable, the UI falls back to a local deterministic engine so you can still screen JSE issuers, compare South African bank benchmarks, and continue into the trade workflow.
      </div>
    </div>
  );
}
