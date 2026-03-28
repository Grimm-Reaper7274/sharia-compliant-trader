import { useEffect, useMemo, useState } from "react";
import { Calculator, Coins, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/common/Button";
import { DataCard } from "@/components/common/DataCard";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { Skeleton } from "@/components/common/Skeleton";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatCurrency, formatPercent } from "@/lib/format";
import { estimatePurification, loadPurificationData } from "@/services/appService";
import { useToast } from "@/providers/ToastProvider";
import type {
  PurificationEstimateDistributionInput,
  PurificationEstimateResult
} from "@/types/shariah";

export function PurificationPage() {
  const { pushToast } = useToast();
  const { data, loading } = useAsyncData(() => loadPurificationData(), []);
  const [selectedRunId, setSelectedRunId] = useState("");
  const [shareCount, setShareCount] = useState(0);
  const [currency, setCurrency] = useState("ZAR");
  const [distributions, setDistributions] = useState<PurificationEstimateDistributionInput[]>([
    {
      reference: "Final dividend",
      grossAmountPerShare: 4.5
    }
  ]);
  const [result, setResult] = useState<PurificationEstimateResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!data || selectedRunId) {
      return;
    }

    const defaultRun = data.runs[0];
    setSelectedRunId(defaultRun?.id ?? "");
    setCurrency("ZAR");
    setShareCount(
      data.portfolio.find((holding) => holding.symbol === defaultRun?.input.symbol)?.shares ?? 50
    );
  }, [data, selectedRunId]);

  const selectedRun = useMemo(
    () => data?.runs.find((run) => run.id === selectedRunId) ?? null,
    [data?.runs, selectedRunId]
  );

  async function handleCalculate() {
    if (!selectedRunId || shareCount <= 0 || distributions.length === 0) {
      pushToast({
        tone: "warning",
        title: "Calculator needs more input",
        description: "Select a run, positive share count, and at least one distribution."
      });
      return;
    }

    setSubmitting(true);
    try {
      const estimate = await estimatePurification(selectedRunId, {
        shareCount,
        currency,
        distributions
      });
      setResult(estimate);
      pushToast({
        tone: "success",
        title: "Purification estimate ready",
        description: "Distribution-level estimate has been recalculated."
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-frame">
      <PageHeader
        eyebrow="Purification"
        title="Translate rand-denominated distributions into a practical purification estimate."
        description="Select any recent screening run, apply South African dividend assumptions, and generate a clean breakdown of the estimated purification amount."
        actions={
          <Button
            leadingIcon={<Calculator className="h-4 w-4" />}
            onClick={handleCalculate}
            disabled={submitting}
          >
            {submitting ? "Calculating..." : "Calculate"}
          </Button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <DataCard
          title="Calculator input"
          description="Use a screened South African issuer and expected distributions to estimate purification."
          icon={<Coins className="h-5 w-5" />}
        >
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-14 rounded-2xl" />
              <Skeleton className="h-14 rounded-2xl" />
              <Skeleton className="h-24 rounded-2xl" />
            </div>
          ) : !data?.runs.length ? (
            <EmptyState
              title="No screened issuers yet"
              description="Run at least one screen before using the purification calculator."
            />
          ) : (
            <div className="space-y-5">
              <label className="grid gap-2">
                <span className="text-sm text-app-muted">Screening run</span>
                <select
                  className="input-shell"
                  value={selectedRunId}
                  onChange={(event) => {
                    const runId = event.target.value;
                    setSelectedRunId(runId);
                    const match = data.portfolio.find(
                      (holding) =>
                        holding.symbol === data.runs.find((run) => run.id === runId)?.input.symbol
                    );
                    setShareCount(match?.shares ?? 50);
                  }}
                >
                  {data.runs.map((run) => (
                    <option key={run.id} value={run.id}>
                      {run.input.symbol} · {run.input.companyName}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid gap-4 md:grid-cols-2">
                <label className="grid gap-2">
                  <span className="text-sm text-app-muted">Share count</span>
                  <input
                    type="number"
                    className="input-shell"
                    value={shareCount}
                    onChange={(event) => setShareCount(Number(event.target.value))}
                  />
                </label>
                <label className="grid gap-2">
                  <span className="text-sm text-app-muted">Currency</span>
                  <input
                    className="input-shell"
                    value={currency}
                    onChange={(event) => setCurrency(event.target.value.toUpperCase())}
                  />
                </label>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-app-text">Distributions</p>
                  <Button
                    variant="secondary"
                    size="sm"
                    leadingIcon={<Plus className="h-4 w-4" />}
                    onClick={() =>
                      setDistributions((current) => [
                        ...current,
                        { reference: "New distribution", grossAmountPerShare: 0 }
                      ])
                    }
                  >
                    Add
                  </Button>
                </div>
                {distributions.map((distribution, index) => (
                  <div
                    key={`${distribution.reference}-${index}`}
                    className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/40 p-4"
                  >
                    <div className="grid gap-4 md:grid-cols-[1fr_180px_auto] md:items-end">
                      <label className="grid gap-2">
                        <span className="text-sm text-app-muted">Reference</span>
                        <input
                          className="input-shell"
                          value={distribution.reference}
                          onChange={(event) =>
                            setDistributions((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index
                                  ? { ...item, reference: event.target.value }
                                  : item
                              )
                            )
                          }
                        />
                      </label>
                      <label className="grid gap-2">
                        <span className="text-sm text-app-muted">Gross per share</span>
                        <input
                          type="number"
                          step="0.01"
                          className="input-shell"
                          value={distribution.grossAmountPerShare}
                          onChange={(event) =>
                            setDistributions((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index
                                  ? {
                                      ...item,
                                      grossAmountPerShare: Number(event.target.value)
                                    }
                                  : item
                              )
                            )
                          }
                        />
                      </label>
                      <Button
                        variant="danger"
                        size="sm"
                        leadingIcon={<Trash2 className="h-4 w-4" />}
                        onClick={() =>
                          setDistributions((current) =>
                            current.filter((_, itemIndex) => itemIndex !== index)
                          )
                        }
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DataCard>

        <DataCard
          title="Estimate output"
          description="A clean explanation layer on top of the calculated rand purification burden."
          icon={<Calculator className="h-5 w-5" />}
        >
          {!result ? (
            <EmptyState
              title="No estimate yet"
              description="Run the calculator to generate a distribution-level purification breakdown."
            />
          ) : (
            <div className="space-y-5">
              <div className="rounded-[30px] border border-app-line/15 bg-app-panel-alt/45 p-6">
                <p className="text-sm text-app-muted">Estimated purification total</p>
                <p className="mt-3 font-display text-5xl font-semibold text-app-text">
                  {formatCurrency(result.estimatedPurificationTotal, result.currency)}
                </p>
                <div className="mt-5 grid gap-3 md:grid-cols-3">
                  <div className="rounded-2xl border border-app-line/15 bg-app-panel/60 p-4">
                    <p className="text-sm text-app-muted">Rate</p>
                    <p className="mt-2 font-medium text-app-text">
                      {formatPercent(result.purificationRate)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-app-line/15 bg-app-panel/60 p-4">
                    <p className="text-sm text-app-muted">Gross distributions</p>
                    <p className="mt-2 font-medium text-app-text">
                      {formatCurrency(result.estimatedGrossDistributionTotal, result.currency)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-app-line/15 bg-app-panel/60 p-4">
                    <p className="text-sm text-app-muted">Required</p>
                    <p className="mt-2 font-medium text-app-text">
                      {result.purificationRequired ? "Yes" : "No"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                {result.breakdown.map((item) => (
                  <div
                    key={item.reference}
                    className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/40 p-5"
                  >
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <p className="font-medium text-app-text">{item.reference}</p>
                        <p className="mt-1 text-sm text-app-muted">
                          Gross per share {formatCurrency(item.grossAmountPerShare, result.currency)}
                        </p>
                      </div>
                      <div className="text-left md:text-right">
                        <p className="text-sm text-app-muted">Purification total</p>
                        <p className="mt-1 font-medium text-app-text">
                          {formatCurrency(item.estimatedPurificationTotal, result.currency)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DataCard>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <DataCard
          title="What this number means"
          description="Use the estimate as a structured planning figure, not as independent jurisprudential advice or South African tax guidance."
        >
          <div className="grid gap-3">
            <div className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/40 p-5 text-sm leading-7 text-app-muted">
              The estimate applies the stored non-compliant income ratio to the gross rand distribution amount you entered.
            </div>
            <div className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/40 p-5 text-sm leading-7 text-app-muted">
              It is most useful when the screening run is current and governance review is complete.
            </div>
          </div>
        </DataCard>

        <DataCard
          title="Selected issuer"
          description="A quick reminder of the screening context behind the current estimate."
        >
          {selectedRun ? (
            <div className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/40 p-5">
              <p className="font-medium text-app-text">
                {selectedRun.input.companyName} ({selectedRun.input.symbol})
              </p>
              <p className="mt-2 text-sm leading-7 text-app-muted">
                {selectedRun.result.purificationGuidance.notes}
              </p>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <div className="rounded-2xl border border-app-line/15 bg-app-panel/60 p-4">
                  <p className="text-sm text-app-muted">As-of date</p>
                  <p className="mt-2 font-medium text-app-text">{selectedRun.input.asOfDate}</p>
                </div>
                <div className="rounded-2xl border border-app-line/15 bg-app-panel/60 p-4">
                  <p className="text-sm text-app-muted">Current rate</p>
                  <p className="mt-2 font-medium text-app-text">
                    {formatPercent(selectedRun.result.purificationGuidance.purificationRate)}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <EmptyState
              title="No issuer selected"
              description="Choose a screening run to anchor the purification calculation."
            />
          )}
        </DataCard>
      </div>
    </div>
  );
}
