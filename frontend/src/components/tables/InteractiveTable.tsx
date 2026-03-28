import { useMemo, useState, type ReactNode } from "react";
import { ArrowDownWideNarrow, ArrowUpNarrowWide } from "lucide-react";
import { cn } from "@/lib/cn";

export interface TableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  sortAccessor?: (row: T) => number | string;
  className?: string;
}

interface InteractiveTableProps<T> {
  rows: T[];
  columns: TableColumn<T>[];
  rowKey: (row: T) => string;
  emptyState?: ReactNode;
}

export function InteractiveTable<T>({
  rows,
  columns,
  rowKey,
  emptyState
}: InteractiveTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const sortedRows = useMemo(() => {
    if (!sortKey) {
      return rows;
    }

    const column = columns.find((item) => item.key === sortKey);

    if (!column?.sortAccessor) {
      return rows;
    }

    return [...rows].sort((left, right) => {
      const leftValue = column.sortAccessor?.(left) ?? "";
      const rightValue = column.sortAccessor?.(right) ?? "";

      if (leftValue === rightValue) {
        return 0;
      }

      if (sortDirection === "asc") {
        return leftValue > rightValue ? 1 : -1;
      }

      return leftValue > rightValue ? -1 : 1;
    });
  }, [columns, rows, sortDirection, sortKey]);

  if (sortedRows.length === 0) {
    return <>{emptyState ?? null}</>;
  }

  return (
    <div className="overflow-hidden rounded-[28px] border border-app-line/15 bg-app-panel/40">
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse">
          <thead>
            <tr className="border-b border-app-line/15 text-left">
              {columns.map((column) => {
                const sortable = Boolean(column.sortAccessor);
                const active = sortKey === column.key;

                return (
                  <th
                    key={column.key}
                    className="px-5 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-app-muted"
                  >
                    <button
                      type="button"
                      disabled={!sortable}
                      onClick={() => {
                        if (!sortable) {
                          return;
                        }

                        if (active) {
                          setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
                        } else {
                          setSortKey(column.key);
                          setSortDirection("desc");
                        }
                      }}
                      className={cn(
                        "inline-flex items-center gap-2 transition",
                        sortable ? "hover:text-app-text" : "cursor-default"
                      )}
                    >
                      {column.header}
                      {sortable && active ? (
                        sortDirection === "asc" ? (
                          <ArrowUpNarrowWide className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowDownWideNarrow className="h-3.5 w-3.5" />
                        )
                      ) : null}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row) => (
              <tr
                key={rowKey(row)}
                className="border-b border-app-line/10 transition last:border-b-0 hover:bg-app-panel-alt/20"
              >
                {columns.map((column) => (
                  <td key={column.key} className={cn("px-5 py-4 align-top", column.className)}>
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
