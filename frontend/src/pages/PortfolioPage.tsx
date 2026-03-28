import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Pencil,
  PieChart,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  WalletCards
} from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { ChartCard } from "@/components/charts/ChartCard";
import { DonutChart } from "@/components/charts/DonutChart";
import { Button } from "@/components/common/Button";
import { ComplianceBadge } from "@/components/common/ComplianceBadge";
import { DataCard } from "@/components/common/DataCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Modal } from "@/components/common/Modal";
import { PageHeader } from "@/components/common/PageHeader";
import { Skeleton } from "@/components/common/Skeleton";
import { StatCard } from "@/components/common/StatCard";
import { InteractiveTable, type TableColumn } from "@/components/tables/InteractiveTable";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatCurrency, formatPercent } from "@/lib/format";
import { loadPortfolioData } from "@/services/appService";
import { stageTradeTicket } from "@/services/marketAccessService";
import { removeHolding, upsertHolding } from "@/services/portfolioService";
import { useToast } from "@/providers/ToastProvider";
import type { PortfolioHolding, TradeTicket } from "@/types/app";

function emptyHolding(): PortfolioHolding {
  return {
    id: "",
    symbol: "",
    companyName: "",
    sector: "Software",
    shares: 0,
    avgPrice: 0,
    marketPrice: 0,
    dayChangePercent: 0,
    complianceTone: "halal",
    purificationRate: 0,
    lastScreenedAt: new Date().toISOString()
  };
}

interface TradeDraft {
  symbol: string;
  companyName: string;
  side: TradeTicket["side"];
  orderType: TradeTicket["orderType"];
  quantity: number;
  route: TradeTicket["route"];
  currency: string;
  limitPrice: number;
  note: string;
}

function emptyTradeDraft(): TradeDraft {
  return {
    symbol: "",
    companyName: "",
    side: "buy",
    orderType: "limit",
    quantity: 0,
    route: "independent",
    currency: "ZAR",
    limitPrice: 0,
    note: ""
  };
}

export function PortfolioPage() {
  const [searchParams] = useSearchParams();
  const { pushToast } = useToast();
  const { data, loading } = useAsyncData(() => loadPortfolioData(), []);
  const [holdings, setHoldings] = useState<PortfolioHolding[]>([]);
  const [tradeTickets, setTradeTickets] = useState<TradeTicket[]>([]);
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState<PortfolioHolding>(emptyHolding());
  const [tradeDraft, setTradeDraft] = useState<TradeDraft>(emptyTradeDraft());

  useEffect(() => {
    if (data) {
      setHoldings(data.holdings);
      setTradeTickets(data.tradeTickets);
    }
  }, [data]);

  useEffect(() => {
    if (!data) {
      return;
    }

    const symbol = searchParams.get("symbol");
    if (!symbol) {
      return;
    }

    const holding = data.holdings.find((item) => item.symbol === symbol);
    const run = data.runs.find((item) => item.input.symbol === symbol);

    setTradeDraft({
      symbol,
      companyName: holding?.companyName ?? run?.input.companyName ?? symbol,
      side: "buy",
      orderType: "limit",
      quantity: holding ? Math.max(1, Math.floor(holding.shares / 4)) : 10,
      route: "independent",
      currency: "ZAR",
      limitPrice: holding?.marketPrice ?? 0,
      note: `Prepared from ${symbol} screening context.`
    });
  }, [data, searchParams]);

  const totalValue = useMemo(
    () => holdings.reduce((sum, holding) => sum + holding.marketPrice * holding.shares, 0),
    [holdings]
  );
  const totalCost = useMemo(
    () => holdings.reduce((sum, holding) => sum + holding.avgPrice * holding.shares, 0),
    [holdings]
  );
  const weightedPurificationRate = useMemo(() => {
    if (totalValue === 0) {
      return 0;
    }

    return holdings.reduce((sum, holding) => {
      const marketValue = holding.marketPrice * holding.shares;
      return sum + (marketValue / totalValue) * holding.purificationRate;
    }, 0);
  }, [holdings, totalValue]);

  const sectorSegments = useMemo(() => {
    const totals = new Map<string, number>();

    holdings.forEach((holding) => {
      const current = totals.get(holding.sector) ?? 0;
      totals.set(holding.sector, current + holding.marketPrice * holding.shares);
    });

    const colors = ["rgb(26,188,156)", "rgb(58,123,255)", "rgb(228,190,93)", "rgb(251,191,36)"];

    return [...totals.entries()].map(([label, value], index) => ({
      label,
      value,
      color: colors[index % colors.length]
    }));
  }, [holdings]);

  function openTradeEditor(holding?: PortfolioHolding) {
    setTradeDraft({
      symbol: holding?.symbol ?? "",
      companyName: holding?.companyName ?? "",
      side: "buy",
      orderType: "limit",
      quantity: holding ? Math.max(1, Math.floor(holding.shares / 4)) : 0,
      route: "independent",
      currency: "ZAR",
      limitPrice: holding?.marketPrice ?? 0,
      note: holding ? `Prepared from ${holding.symbol} portfolio context.` : ""
    });
  }

  const columns: TableColumn<PortfolioHolding>[] = [
    {
      key: "symbol",
      header: "Holding",
      sortAccessor: (holding) => holding.symbol,
      render: (holding) => (
        <div>
          <p className="font-medium text-app-text">{holding.symbol}</p>
          <p className="text-sm text-app-muted">{holding.companyName}</p>
        </div>
      )
    },
    {
      key: "shares",
      header: "Position",
      sortAccessor: (holding) => holding.shares,
      render: (holding) => (
        <div>
          <p className="text-app-text">{holding.shares} shares</p>
          <p className="text-xs text-app-muted">{holding.sector}</p>
        </div>
      )
    },
    {
      key: "value",
      header: "Market value",
      sortAccessor: (holding) => holding.marketPrice * holding.shares,
      render: (holding) => (
        <div>
          <p className="text-app-text">{formatCurrency(holding.marketPrice * holding.shares)}</p>
          <p className="text-xs text-app-muted">@ {formatCurrency(holding.marketPrice)}</p>
        </div>
      )
    },
    {
      key: "status",
      header: "Compliance",
      render: (holding) => <ComplianceBadge tone={holding.complianceTone} size="sm" />
    },
    {
      key: "purification",
      header: "Purification",
      sortAccessor: (holding) => holding.purificationRate,
      render: (holding) => (
        <span className="text-sm text-app-text">{formatPercent(holding.purificationRate)}</span>
      )
    },
    {
      key: "actions",
      header: "Actions",
      render: (holding) => (
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            leadingIcon={<ArrowUpRight className="h-4 w-4" />}
            onClick={() => openTradeEditor(holding)}
          >
            Trade
          </Button>
          <Button
            size="sm"
            variant="ghost"
            leadingIcon={<Pencil className="h-4 w-4" />}
            onClick={() => {
              setDraft(holding);
              setEditorOpen(true);
            }}
          >
            Edit
          </Button>
          <Button
            size="sm"
            variant="danger"
            leadingIcon={<Trash2 className="h-4 w-4" />}
            onClick={() => {
              const next = removeHolding(holding.id);
              setHoldings(next);
              pushToast({
                tone: "info",
                title: `${holding.symbol} removed`,
                description: "The holding has been removed from the local portfolio."
              });
            }}
          >
            Remove
          </Button>
        </div>
      )
    }
  ];

  return (
    <div className="page-frame">
      <PageHeader
        eyebrow="Portfolio"
        title="Monitor holdings, stage JSE trades, and keep compliance visible at all times."
        description="Keep market exposure, South African cash funding routes, Shariah posture, and purification drag visible enough to support deliberate portfolio decisions."
        actions={
          <>
            <Button variant="secondary" leadingIcon={<WalletCards className="h-4 w-4" />} onClick={() => openTradeEditor()}>
              Stage trade
            </Button>
            <Button
              leadingIcon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setDraft(emptyHolding());
                setEditorOpen(true);
              }}
            >
              Add holding
            </Button>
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
              label="Portfolio value"
              value={formatCurrency(totalValue)}
              delta={formatCurrency(totalValue - totalCost)}
              tone={totalValue >= totalCost ? "positive" : "negative"}
              helper="Mark to market"
              icon={<PieChart className="h-5 w-5" />}
            />
            <StatCard
              label="Compliant holdings"
              value={String(holdings.filter((holding) => holding.complianceTone === "halal").length)}
              delta={`${formatPercent(
                holdings.filter((holding) => holding.complianceTone === "halal").length /
                  Math.max(holdings.length, 1),
                0
              )} share`}
              tone="positive"
              helper="Current investable core"
              icon={<ShieldCheck className="h-5 w-5" />}
            />
            <StatCard
              label="Needs review"
              value={String(
                holdings.filter((holding) => holding.complianceTone === "doubtful").length
              )}
              delta={`${formatPercent(
                holdings.filter((holding) => holding.complianceTone === "doubtful").length /
                  Math.max(holdings.length, 1),
                0
              )} share`}
              helper="Refresh evidence or governance"
              icon={<ShieldAlert className="h-5 w-5" />}
            />
            <StatCard
              label="Weighted purification"
              value={formatPercent(weightedPurificationRate)}
              delta="Distribution-adjusted"
              helper="Portfolio burden estimate"
              icon={<ShieldCheck className="h-5 w-5" />}
            />
          </>
        )}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <DataCard
          title="Holdings"
          description="Editable holdings table with live compliance posture."
        >
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-14 rounded-2xl" />
              <Skeleton className="h-14 rounded-2xl" />
            </div>
          ) : holdings.length === 0 ? (
            <EmptyState
              title="No holdings yet"
              description="Add your first position to start tracking compliance and purification impact."
              action={
                <Button
                  leadingIcon={<Plus className="h-4 w-4" />}
                  onClick={() => {
                    setDraft(emptyHolding());
                    setEditorOpen(true);
                  }}
                >
                  Add holding
                </Button>
              }
            />
          ) : (
            <InteractiveTable rows={holdings} columns={columns} rowKey={(holding) => holding.id} />
          )}
        </DataCard>

        <ChartCard
          title="Allocation"
          description="Sector concentration by current market value."
        >
          {loading ? (
            <Skeleton className="h-72 rounded-3xl" />
          ) : (
            <DonutChart
              centerLabel="Portfolio"
              centerValue={formatCurrency(totalValue)}
              segments={sectorSegments}
            />
          )}
        </ChartCard>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <DataCard
          title="Independent trading desk"
          description="Stage a JSE trade and choose whether to fund it independently or through a linked bank."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-sm text-app-muted">Ticker</span>
              <input
                className="input-shell"
                value={tradeDraft.symbol}
                onChange={(event) =>
                  setTradeDraft((current) => ({ ...current, symbol: event.target.value.toUpperCase() }))
                }
              />
            </label>
            <label className="grid gap-2">
              <span className="text-sm text-app-muted">Company name</span>
              <input
                className="input-shell"
                value={tradeDraft.companyName}
                onChange={(event) =>
                  setTradeDraft((current) => ({ ...current, companyName: event.target.value }))
                }
              />
            </label>
            <label className="grid gap-2">
              <span className="text-sm text-app-muted">Side</span>
              <select
                className="input-shell"
                value={tradeDraft.side}
                onChange={(event) =>
                  setTradeDraft((current) => ({
                    ...current,
                    side: event.target.value as TradeTicket["side"]
                  }))
                }
              >
                <option value="buy">Buy</option>
                <option value="sell">Sell</option>
              </select>
            </label>
            <label className="grid gap-2">
              <span className="text-sm text-app-muted">Route</span>
              <select
                className="input-shell"
                value={tradeDraft.route}
                onChange={(event) =>
                  setTradeDraft((current) => ({
                    ...current,
                    route: event.target.value as TradeTicket["route"]
                  }))
                }
              >
                <option value="independent">Independent</option>
                <option value="linked_bank">Linked bank</option>
              </select>
            </label>
            <label className="grid gap-2">
              <span className="text-sm text-app-muted">Order type</span>
              <select
                className="input-shell"
                value={tradeDraft.orderType}
                onChange={(event) =>
                  setTradeDraft((current) => ({
                    ...current,
                    orderType: event.target.value as TradeTicket["orderType"]
                  }))
                }
              >
                <option value="limit">Limit</option>
                <option value="market">Market</option>
              </select>
            </label>
            <label className="grid gap-2">
              <span className="text-sm text-app-muted">Quantity</span>
              <input
                type="number"
                className="input-shell"
                value={tradeDraft.quantity}
                onChange={(event) =>
                  setTradeDraft((current) => ({ ...current, quantity: Number(event.target.value) }))
                }
              />
            </label>
            <label className="grid gap-2">
              <span className="text-sm text-app-muted">Limit price</span>
              <input
                type="number"
                className="input-shell"
                value={tradeDraft.limitPrice}
                onChange={(event) =>
                  setTradeDraft((current) => ({
                    ...current,
                    limitPrice: Number(event.target.value)
                  }))
                }
              />
            </label>
            <label className="grid gap-2">
              <span className="text-sm text-app-muted">Currency</span>
              <input
                className="input-shell"
                value={tradeDraft.currency}
                onChange={(event) =>
                  setTradeDraft((current) => ({
                    ...current,
                    currency: event.target.value.toUpperCase()
                  }))
                }
              />
            </label>
            <label className="grid gap-2 md:col-span-2">
              <span className="text-sm text-app-muted">Execution note</span>
              <textarea
                className="min-h-[110px] w-full rounded-3xl border border-app-line/20 bg-app-panel/60 px-4 py-3 text-sm text-app-text outline-none transition placeholder:text-app-muted/70 focus:border-app-brand/60 focus:bg-app-panel-alt/70"
                value={tradeDraft.note}
                onChange={(event) =>
                  setTradeDraft((current) => ({ ...current, note: event.target.value }))
                }
              />
            </label>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[28px] border border-app-line/15 bg-app-panel-alt/35 p-4">
            <div>
              <p className="text-sm text-app-muted">Available settlement rails</p>
              <p className="mt-1 text-app-text">
                {data?.bankLinks.filter((bankLink) => bankLink.status === "connected").length ?? 0} connected
              </p>
            </div>
            <Button
              leadingIcon={<WalletCards className="h-4 w-4" />}
              onClick={() => {
                if (!tradeDraft.symbol || !tradeDraft.companyName || tradeDraft.quantity <= 0) {
                  pushToast({
                    tone: "warning",
                    title: "Trade ticket needs more input",
                    description: "Enter a symbol, company name, and positive quantity."
                  });
                  return;
                }

                const ticket = stageTradeTicket({
                  symbol: tradeDraft.symbol,
                  companyName: tradeDraft.companyName,
                  side: tradeDraft.side,
                  orderType: tradeDraft.orderType,
                  quantity: tradeDraft.quantity,
                  route: tradeDraft.route,
                  venue: "JSE",
                  currency: tradeDraft.currency,
                  limitPrice: tradeDraft.orderType === "limit" ? tradeDraft.limitPrice : undefined,
                  note: tradeDraft.note
                });
                setTradeTickets((current) => [ticket, ...current].slice(0, 12));
                pushToast({
                  tone: "success",
                  title: `${ticket.symbol} ticket staged`,
                  description: "The trade ticket has been added to the local execution blotter."
                });
              }}
            >
              Stage ticket
            </Button>
          </div>
        </DataCard>

        <DataCard
          title="Purification estimate"
          description="A quick portfolio-level purification sense check."
        >
          <div className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/40 p-5">
            <p className="text-sm text-app-muted">Estimated purification burden</p>
            <p className="mt-3 font-display text-4xl font-semibold text-app-text">
              {formatCurrency(totalValue * weightedPurificationRate)}
            </p>
            <p className="mt-4 text-sm leading-7 text-app-muted">
              This rough estimate multiplies total marked value by the weighted purification rate.
              Use the dedicated purification workspace for distribution-level calculations.
            </p>
          </div>
        </DataCard>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <DataCard
          title="Risk and compliance insights"
          description="High-signal observations for South African portfolio oversight."
        >
          <div className="grid gap-3">
            <div className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/40 p-5">
              <p className="font-medium text-app-text">Concentration</p>
              <p className="mt-2 text-sm leading-7 text-app-muted">
                {sectorSegments[0]
                  ? `${sectorSegments[0].label} is your largest sector exposure at ${formatPercent(
                      sectorSegments[0].value / Math.max(totalValue, 1)
                    )}.`
                  : "No concentration insight is available until holdings are added."}
              </p>
            </div>
            <div className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/40 p-5">
              <p className="font-medium text-app-text">Governance watch</p>
              <p className="mt-2 text-sm leading-7 text-app-muted">
                {holdings.filter((holding) => holding.complianceTone !== "halal").length} holdings
                currently require closer review before adding incremental capital.
              </p>
            </div>
          </div>
        </DataCard>

        <DataCard
          title="Recent trade tickets"
          description="Locally staged self-directed JSE orders and linked-bank execution tickets."
        >
          <div className="space-y-3">
            {tradeTickets.map((ticket) => (
              <div
                key={ticket.id}
                className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/40 p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-app-text">
                      {ticket.side.toUpperCase()} {ticket.symbol}
                    </p>
                    <p className="mt-1 text-sm text-app-muted">
                      {ticket.quantity} shares · {ticket.orderType} · {ticket.route.replace("_", " ")}
                    </p>
                  </div>
                  <span className="rounded-full border border-app-line/15 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-app-muted">
                    {ticket.status.replace("_", " ")}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-6 text-app-muted">{ticket.note}</p>
              </div>
            ))}
          </div>
        </DataCard>
      </div>

      <Modal
        open={editorOpen}
        title={draft.id ? "Edit holding" : "Add holding"}
        onClose={() => setEditorOpen(false)}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-2">
            <span className="text-sm text-app-muted">Ticker</span>
            <input
              className="input-shell"
              value={draft.symbol}
              onChange={(event) => setDraft((current) => ({ ...current, symbol: event.target.value.toUpperCase() }))}
            />
          </label>
          <label className="grid gap-2">
            <span className="text-sm text-app-muted">Company name</span>
            <input
              className="input-shell"
              value={draft.companyName}
              onChange={(event) => setDraft((current) => ({ ...current, companyName: event.target.value }))}
            />
          </label>
          <label className="grid gap-2">
            <span className="text-sm text-app-muted">Sector</span>
            <input
              className="input-shell"
              value={draft.sector}
              onChange={(event) => setDraft((current) => ({ ...current, sector: event.target.value }))}
            />
          </label>
          <label className="grid gap-2">
            <span className="text-sm text-app-muted">Shares</span>
            <input
              type="number"
              className="input-shell"
              value={draft.shares}
              onChange={(event) => setDraft((current) => ({ ...current, shares: Number(event.target.value) }))}
            />
          </label>
          <label className="grid gap-2">
            <span className="text-sm text-app-muted">Average cost</span>
            <input
              type="number"
              className="input-shell"
              value={draft.avgPrice}
              onChange={(event) => setDraft((current) => ({ ...current, avgPrice: Number(event.target.value) }))}
            />
          </label>
          <label className="grid gap-2">
            <span className="text-sm text-app-muted">Market price</span>
            <input
              type="number"
              className="input-shell"
              value={draft.marketPrice}
              onChange={(event) =>
                setDraft((current) => ({ ...current, marketPrice: Number(event.target.value) }))
              }
            />
          </label>
          <label className="grid gap-2">
            <span className="text-sm text-app-muted">Compliance tone</span>
            <select
              className="input-shell"
              value={draft.complianceTone}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  complianceTone: event.target.value as PortfolioHolding["complianceTone"]
                }))
              }
            >
              <option value="halal">Halal</option>
              <option value="doubtful">Doubtful</option>
              <option value="non_compliant">Non-compliant</option>
            </select>
          </label>
          <label className="grid gap-2">
            <span className="text-sm text-app-muted">Purification rate</span>
            <input
              type="number"
              step={0.001}
              className="input-shell"
              value={draft.purificationRate}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  purificationRate: Number(event.target.value)
                }))
              }
            />
          </label>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setEditorOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              const payload = {
                ...draft,
                id: draft.id || `holding-${draft.symbol.toLowerCase()}`
              };
              const next = upsertHolding(payload);
              setHoldings(next);
              setEditorOpen(false);
              pushToast({
                tone: "success",
                title: `${payload.symbol} saved`,
                description: "Portfolio holdings updated successfully."
              });
            }}
          >
            Save holding
          </Button>
        </div>
      </Modal>
    </div>
  );
}
