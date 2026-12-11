"use client";

import { Download, Columns3, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import { useTableContext } from "./data-table-features";
import { exportRowsToCsv } from "./export-csv";

type DataTableToolbarProps = {
  /** The table's own filters (API-side); replaces the quick search. */
  filters?: React.ReactNode;
  showSearch?: boolean;
  searchPlaceholder?: string;
  exportFilename?: string;
};

function columnTitle(column: { id: string; columnDef: { header?: unknown; meta?: unknown } }) {
  const meta = column.columnDef.meta as { title?: string } | undefined;
  if (meta?.title) return meta.title;
  return typeof column.columnDef.header === "string" ? column.columnDef.header : column.id;
}

export function DataTableToolbar({
  filters,
  showSearch = true,
  searchPlaceholder = "Search…",
  exportFilename = "export",
}: DataTableToolbarProps) {
  const table = useTableContext();
  const globalFilter = (table.state.globalFilter as string) ?? "";
  const selectedCount = table.getSelectedRowModel().rows.length;

  function handleExport() {
    const rows = table.getFilteredRowModel().rows.map((row) => row.original);
    const columns = table
      .getAllColumns()
      .filter((column) => column.getCanHide() || column.getIsVisible())
      .filter((column) => column.id !== "select")
      .map((column) => ({
        id: column.id,
        header: columnTitle(column),
        getValue: (row: (typeof rows)[number]) => {
          const found = table
            .getCoreRowModel()
            .rows.find((item) => item.original === row);
          return found?.getValue(column.id);
        },
      }));

    exportRowsToCsv({
      filename: exportFilename,
      columns,
      rows,
    });
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {filters ? (
        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">{filters}</div>
      ) : !showSearch ? (
        <div />
      ) : (
      <div className="relative w-full max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" />
        <Input
          value={globalFilter}
          onChange={(event) => table.setGlobalFilter(event.target.value)}
          placeholder={searchPlaceholder}
          className="h-10 rounded-lg border-border bg-background pl-9 pr-9"
        />
        {globalFilter ? (
          <button
            type="button"
            className="absolute top-1/2 right-3 -translate-y-1/2 text-ink-muted hover:text-ink"
            aria-label="Clear search"
            onClick={() => table.setGlobalFilter("")}
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>
      )}

      <div className="flex shrink-0 flex-wrap items-center gap-2 self-end sm:self-auto">
        {selectedCount > 0 ? (
          <p className="text-xs font-medium text-ink-muted">
            {selectedCount} selected
          </p>
        ) : null}

        <Popover>
          <PopoverTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-10 rounded-lg"
              />
            }
          >
            <Columns3 data-icon="inline-start" />
            Columns
          </PopoverTrigger>
          <PopoverContent align="end" className="w-56 p-3">
            <p className="mb-3 text-xs font-semibold tracking-wide text-ink-muted uppercase">
              Toggle columns
            </p>
            <div className="space-y-2">
              {table
                .getAllColumns()
                .filter((column) => column.getCanHide())
                .map((column) => (
                  <label
                    key={column.id}
                    className="flex cursor-pointer items-center gap-2 text-sm text-ink"
                  >
                    <Checkbox
                      checked={column.getIsVisible()}
                      onCheckedChange={(checked) =>
                        column.toggleVisibility(checked === true)
                      }
                    />
                    <span className="capitalize">{columnTitle(column)}</span>
                  </label>
                ))}
            </div>
          </PopoverContent>
        </Popover>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-10 rounded-lg"
          onClick={handleExport}
        >
          <Download data-icon="inline-start" />
          Export CSV
        </Button>
      </div>
    </div>
  );
}
