import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Eye, RefreshCw, SearchCode, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/common/Button";
import { ComplianceBadge } from "@/components/common/ComplianceBadge";
import { DataCard } from "@/components/common/DataCard";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { SearchBar } from "@/components/common/SearchBar";
import { Skeleton } from "@/components/common/Skeleton";
import { StockCard } from "@/components/screening/StockCard";
import { InteractiveTable, type TableColumn } from "@/components/tables/InteractiveTable";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatDate } from "@/lib/format";
import { loadWatchlistData } from "@/services/appService";
import { removeWatchlistItem, upsertWatchlistItem } from "@/services/watchlistService";
import { useToast } from "@/providers/ToastProvider";
import type { WatchlistItem } from "@/types/app";

export function WatchlistPage() {
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const { data, loading } = useAsyncData(() => loadWatchlistData(), []);
  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [searchValue, setSearchValue] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | WatchlistItem["complianceTone"]>("all");
  const [sortBy, setSortBy] = useState<"recent" | "symbol" | "review">("recent");
  const deferredSearch = useDeferredValue(searchValue);

  useEffect(() => {
    if (data) {
      setItems(data.watchlist);
    }
  }, [data]);

  const filteredItems = useMemo(() => {
    const search = deferredSearch.trim().toLowerCase();
    const next = items.filter((item) => {
      const matchesSearch =
        search.length === 0 ||
        item.symbol.toLowerCase().includes(search) ||
        item.companyName.toLowerCase().includes(search);
      const matchesStatus = statusFilter === "all" || item.complianceTone === statusFilter;
      return matchesSearch && matchesStatus;
    });

    return [...next].sort((left, right) => {
      if (sortBy === "symbol") {
        return left.symbol.localeCompare(right.symbol);
      }

      if (sortBy === "review") {
        return (left.nextReviewDate ?? "").localeCompare(right.nextReviewDate ?? "");
      }

      return right.lastScreenedAt.localeCompare(left.lastScreenedAt);
    });
  }, [deferredSearch, items, sortBy, statusFilter]);

  const columns: TableColumn<WatchlistItem>[] = [
    {
      key: "symbol",
      header: "Issuer",
      sortAccessor: (item) => item.symbol,
      render: (item) => (
        <div>
          <p className="font-medium text-app-text">{item.symbol}</p>
          <p className="text-sm text-app-muted">{item.companyName}</p>
        </div>
      )
    },
    {
      key: "thesis",
      header: "Thesis",
      render: (item) => (
        <div className="max-w-sm">
          <p className="text-sm leading-6 text-app-muted">{item.thesis}</p>
          {item.catalyst ? (
            <p className="mt-2 text-[11px] uppercase tracking-[0.18em] text-app-muted">
              Catalyst: {item.catalyst}
            </p>
          ) : null}
        </div>
      )
    },
    {
      key: "status",
      header: "Compliance",
      render: (item) => <ComplianceBadge tone={item.complianceTone} size="sm" />
    },
    {
      key: "review",
      header: "Next review",
      sortAccessor: (item) => item.nextReviewDate ?? "",
      render: (item) => (
        <span className="text-sm text-app-text">
          {item.nextReviewDate ? formatDate(item.nextReviewDate) : "Not scheduled"}
        </span>
      )
    },
    {
      key: "actions",
      header: "Actions",
      render: (item) => {
        const run = data?.runs.find((candidate) => candidate.input.symbol === item.symbol);

        return (
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              leadingIcon={<RefreshCw className="h-4 w-4" />}
              onClick={() => navigate(`/screening?symbol=${encodeURIComponent(item.symbol)}`)}
            >
              Re-screen
            </Button>
            <Button
              size="sm"
              variant="secondary"
              leadingIcon={<Eye className="h-4 w-4" />}
              onClick={() =>
                navigate(run ? `/screening/${run.id}` : `/screening?symbol=${encodeURIComponent(item.symbol)}`)
              }
            >
              View
            </Button>
            <Button
              size="sm"
              variant="danger"
              leadingIcon={<Trash2 className="h-4 w-4" />}
              onClick={() => {
                const next = removeWatchlistItem(item.id);
                setItems(next);
                pushToast({
                  tone: "info",
                  title: `${item.symbol} removed`,
                  description: "The symbol has been removed from the watchlist."
                });
              }}
            >
              Remove
            </Button>
          </div>
        );
      }
    }
  ];

  return (
    <div className="page-frame">
      <PageHeader
        eyebrow="Watchlist"
        title="Keep target JSE issuers visible without losing compliance context."
        description="Track the South African names you care about, rescreen them quickly, and filter the list by status, catalyst, and review cadence."
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_0.92fr]">
        <DataCard
          title="Watchlist"
            description="Search, filter, and act on saved South African issuers."
          >
          <div className="mb-5 grid gap-4 lg:grid-cols-[1.4fr_0.8fr_0.8fr]">
            <SearchBar
              value={searchValue}
              onChange={setSearchValue}
               placeholder="Search JSE ticker or company"
            />
            <select
              className="input-shell"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as typeof statusFilter)
              }
            >
              <option value="all">All statuses</option>
              <option value="halal">Halal</option>
              <option value="doubtful">Doubtful</option>
              <option value="non_compliant">Non-compliant</option>
            </select>
            <select
              className="input-shell"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as typeof sortBy)}
            >
              <option value="recent">Sort: recent</option>
              <option value="symbol">Sort: symbol</option>
              <option value="review">Sort: review date</option>
            </select>
          </div>

          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-14 rounded-2xl" />
              <Skeleton className="h-14 rounded-2xl" />
            </div>
          ) : filteredItems.length === 0 ? (
            <EmptyState
              icon={<SearchCode className="h-8 w-8" />}
              title="No watchlist items match"
              description="Add a JSE template or relax the current filters."
            />
          ) : (
            <InteractiveTable rows={filteredItems} columns={columns} rowKey={(item) => item.id} />
          )}
        </DataCard>

        <DataCard
          title="Add from trending symbols"
          description="Seed the watchlist with local product templates and benchmark bank names."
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
                        onClick={() => {
                          const run = data.runs.find((candidate) => candidate.input.symbol === symbol.symbol);
                          const next = upsertWatchlistItem({
                            id: `watch-${symbol.symbol.toLowerCase()}`,
                            symbol: symbol.symbol,
                            companyName: symbol.companyName,
                            sector: symbol.sector,
                            thesis: symbol.focus,
                            price: symbol.price,
                            changePercent: symbol.changePercent,
                            complianceTone: run ? run.result.compliant ? "halal" : "non_compliant" : "doubtful",
                            lastScreenedAt: run?.createdAt ?? new Date().toISOString(),
                            nextReviewDate: run?.review.nextReviewDate
                          });
                          setItems(next);
                          pushToast({
                            tone: "success",
                            title: `${symbol.symbol} added to watchlist`,
                            description: "The issuer is now in your saved watchlist."
                          });
                        }}
                      >
                        Add to watchlist
                      </Button>
                    }
                  />
                ))}
          </div>
        </DataCard>
      </div>
    </div>
  );
}
