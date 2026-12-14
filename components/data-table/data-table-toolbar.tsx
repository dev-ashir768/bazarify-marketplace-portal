"use client";

import { useState } from "react";
import { Columns3, Download, FileSpreadsheet, FileText, ListFilter, RefreshCw } from "lucide-react";
import { SearchFilter } from "@/components/shared/filters";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

import { useTableContext } from "./data-table-features";
import { exportRowsToCsv } from "./export-csv";
import { exportRowsToExcel } from "./export-excel";

export type DataTableFilterValues = Record<string, string | undefined>;

export type DataTableFilterApi = {
  values: DataTableFilterValues;
  set: (key: string, value: string | undefined) => void;
};

type DataTableToolbarProps = {
  /**
   * Filter fields for the sheet. Prefer a render fn + `filterValues` / `onApplyFilters`
   * so Apply / Cancel / Reset work against a draft.
   */
  filters?: React.ReactNode | ((api: DataTableFilterApi) => React.ReactNode);
  /** Committed filter values (usually from the URL). Snapshotted into draft when the sheet opens. */
  filterValues?: DataTableFilterValues;
  /** Commit draft filters (Apply). */
  onApplyFilters?: (values: DataTableFilterValues) => void;
  showSearch?: boolean;
  searchPlaceholder?: string;
  exportFilename?: string;
  onRefetch?: () => void;
  isFetching?: boolean;
  activeFilterCount?: number;
};

function columnTitle(column: { id: string; columnDef: { header?: unknown; meta?: unknown } }) {
  const meta = column.columnDef.meta as { title?: string } | undefined;
  if (meta?.title) return meta.title;
  return typeof column.columnDef.header === "string" ? column.columnDef.header : column.id;
}

function ToolbarIconButton({
  label,
  className,
  children,
  ...props
}: React.ComponentProps<typeof Button> & { label: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="icon"
            className={cn("size-9 rounded-lg", className)}
            aria-label={label}
            {...props}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function clearedValues(keys: string[]): DataTableFilterValues {
  return Object.fromEntries(keys.map((key) => [key, undefined]));
}

export function DataTableToolbar({
  filters,
  filterValues,
  onApplyFilters,
  showSearch = true,
  searchPlaceholder = "Search…",
  exportFilename = "export",
  onRefetch,
  isFetching = false,
  activeFilterCount = 0,
}: DataTableToolbarProps) {
  const table = useTableContext();
  const globalFilter = (table.state.globalFilter as string) ?? "";
  const selectedCount = table.getSelectedRowModel().rows.length;
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draft, setDraft] = useState<DataTableFilterValues>({});

  const draftMode = typeof filters === "function" && !!onApplyFilters;

  function openFilters() {
    setDraft({ ...(filterValues ?? {}) });
    setFiltersOpen(true);
  }

  function handleFiltersOpenChange(open: boolean) {
    if (open) setDraft({ ...(filterValues ?? {}) });
    setFiltersOpen(open);
  }

  function handleApply() {
    if (onApplyFilters) onApplyFilters(draft);
    setFiltersOpen(false);
  }

  function handleReset() {
    const keys = Object.keys(filterValues ?? draft);
    const cleared = clearedValues(keys);
    setDraft(cleared);
    if (onApplyFilters) onApplyFilters(cleared);
    setFiltersOpen(false);
  }

  function handleCancel() {
    setFiltersOpen(false);
  }

  function exportColumns() {
    const rows = table.getFilteredRowModel().rows.map((row) => row.original);
    const columns = table
      .getAllColumns()
      .filter((column) => column.getCanHide() || column.getIsVisible())
      .filter((column) => column.id !== "select")
      .map((column) => ({
        id: column.id,
        header: columnTitle(column),
        getValue: (row: (typeof rows)[number]) => {
          const found = table.getCoreRowModel().rows.find((item) => item.original === row);
          return found?.getValue(column.id);
        },
      }));
    return { rows, columns };
  }

  function handleExportCsv() {
    const { rows, columns } = exportColumns();
    exportRowsToCsv({ filename: exportFilename, columns, rows });
  }

  function handleExportExcel() {
    const { rows, columns } = exportColumns();
    exportRowsToExcel({ filename: exportFilename, columns, rows });
  }

  const filterContent =
    typeof filters === "function"
      ? filters({
          values: draftMode ? draft : (filterValues ?? {}),
          set: (key, value) => setDraft((prev) => ({ ...prev, [key]: value })),
        })
      : filters;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {!filters && showSearch ? (
        <SearchFilter
          value={globalFilter || undefined}
          onChange={(v) => table.setGlobalFilter(v ?? "")}
          placeholder={searchPlaceholder}
          className="w-full sm:w-80"
        />
      ) : (
        <div className="min-w-0 flex-1" />
      )}

      <div className="flex shrink-0 flex-wrap items-center gap-1.5 self-end sm:self-auto">
        {selectedCount > 0 ? (
          <p className="mr-1 text-xs font-medium text-ink-muted">{selectedCount} selected</p>
        ) : null}

        <DropdownMenu>
          <Tooltip>
            <TooltipTrigger
              render={
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-9 rounded-lg"
                      aria-label="Export"
                    />
                  }
                />
              }
            >
              <Download />
            </TooltipTrigger>
            <TooltipContent>Export</TooltipContent>
          </Tooltip>
          <DropdownMenuContent align="end" className="min-w-40">
            <DropdownMenuItem onClick={handleExportCsv}>
              <FileText />
              Export CSV
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleExportExcel}>
              <FileSpreadsheet />
              Export Excel
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {onRefetch ? (
          <ToolbarIconButton label="Refresh" disabled={isFetching} onClick={onRefetch}>
            <RefreshCw className={cn(isFetching && "animate-spin")} />
          </ToolbarIconButton>
        ) : null}

        {filters ? (
          <>
            <ToolbarIconButton label="Filters" className="relative" onClick={openFilters}>
              <ListFilter />
              {activeFilterCount > 0 ? (
                <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-brand text-[10px] font-semibold text-white">
                  {activeFilterCount > 9 ? "9+" : activeFilterCount}
                </span>
              ) : null}
            </ToolbarIconButton>
            <Sheet open={filtersOpen} onOpenChange={handleFiltersOpenChange}>
              <SheetContent side="right" className="gap-0 sm:max-w-md">
                <SheetHeader className="border-b border-border">
                  <SheetTitle>Filters</SheetTitle>
                  <SheetDescription>Narrow the rows shown in this table.</SheetDescription>
                </SheetHeader>
                <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">{filterContent}</div>
                <SheetFooter className="mt-auto flex-row items-center justify-between gap-2 border-t border-border sm:flex-row">
                  <Button type="button" variant="ghost" onClick={handleReset}>
                    Reset filters
                  </Button>
                  <div className="flex items-center gap-2">
                    <Button type="button" variant="outline" onClick={handleCancel}>
                      Cancel
                    </Button>
                    <Button type="button" onClick={handleApply}>
                      Apply
                    </Button>
                  </div>
                </SheetFooter>
              </SheetContent>
            </Sheet>
          </>
        ) : null}

        <Popover>
          <Tooltip>
            <TooltipTrigger
              render={
                <PopoverTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-9 rounded-lg"
                      aria-label="Columns"
                    />
                  }
                />
              }
            >
              <Columns3 />
            </TooltipTrigger>
            <TooltipContent>Columns</TooltipContent>
          </Tooltip>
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
                      onCheckedChange={(checked) => column.toggleVisibility(checked === true)}
                    />
                    <span className="capitalize">{columnTitle(column)}</span>
                  </label>
                ))}
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
