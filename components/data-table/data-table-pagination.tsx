"use client";

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

import { FloatingSelect } from "@/components/shared/floating-select";
import { formatNumber } from "@/lib/format";

import { useTableContext } from "./data-table-features";
import { IconButton } from "@/components/shared/icon-button";

/** Page sizes offered everywhere (admin list APIs accept up to 200). */
export const PAGE_SIZES = [10, 20, 25, 50, 100, 200];

function sizeOptions(current: number) {
  const sizes = PAGE_SIZES.includes(current) ? PAGE_SIZES : [...PAGE_SIZES, current].sort((a, b) => a - b);
  return sizes.map((n) => ({ value: String(n), label: String(n) }));
}

function RowsPerPage({ value, onChange }: { value: number; onChange: (size: number) => void }) {
  return (
    <FloatingSelect
      label="Rows per page"
      name="rows-per-page"
      options={sizeOptions(value)}
      value={String(value)}
      onChange={(v) => v && onChange(Number(v))}
      isClearable={false}
      isSearchable={false}
      menuPlacement="top"
      portalMenu
      className="w-36"
    />
  );
}

/** The API pages the data: the footer moves `offset` instead of paging loaded rows. */
export type ServerPagination = {
  total: number | undefined;
  limit: number;
  offset: number;
  onOffset: (offset: number) => void;
  /** Shows the rows-per-page select; should go back to the first page. */
  onLimit?: (limit: number) => void;
};

export function DataTablePagination({ server }: { server?: ServerPagination }) {
  const table = useTableContext();
  if (server) return <ServerFooter {...server} />;
  const pageIndex = table.state.pagination.pageIndex;
  const pageSize = table.state.pagination.pageSize;
  const pageCount = Math.max(table.getPageCount(), 1);
  const selectedCount = table.getFilteredSelectedRowModel().rows.length;
  const filteredCount = table.getFilteredRowModel().rows.length;

  return (
    <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-ink-muted">
        {selectedCount > 0
          ? `${selectedCount} of ${filteredCount} row(s) selected`
          : `${filteredCount} row(s)`}
      </p>

      <div className="flex flex-wrap items-center gap-4">
        <RowsPerPage value={pageSize} onChange={(size) => table.setPageSize(size)} />

        <p className="text-xs font-medium text-ink">
          Page {pageIndex + 1} of {pageCount}
        </p>

        <div className="flex items-center gap-1">
          <IconButton
            type="button"
            variant="outline"
            size="icon-sm"
            className="size-8 rounded-lg"
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
            label="First page"
          >
            <ChevronsLeft className="size-4" />
          </IconButton>
          <IconButton
            type="button"
            variant="outline"
            size="icon-sm"
            className="size-8 rounded-lg"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            label="Previous page"
          >
            <ChevronLeft className="size-4" />
          </IconButton>
          <IconButton
            type="button"
            variant="outline"
            size="icon-sm"
            className="size-8 rounded-lg"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            label="Next page"
          >
            <ChevronRight className="size-4" />
          </IconButton>
          <IconButton
            type="button"
            variant="outline"
            size="icon-sm"
            className="size-8 rounded-lg"
            onClick={() => table.setPageIndex(pageCount - 1)}
            disabled={!table.getCanNextPage()}
            label="Last page"
          >
            <ChevronsRight className="size-4" />
          </IconButton>
        </div>
      </div>
    </div>
  );
}

function ServerFooter({ total, limit, offset, onOffset, onLimit }: ServerPagination) {
  const count = total ?? 0;
  const page = Math.floor(offset / limit) + 1;
  const pages = Math.max(1, Math.ceil(count / limit));
  const go = (p: number) => onOffset(Math.min(Math.max(p, 1), pages) * limit - limit);
  const nav = "size-8 rounded-lg";
  return (
    <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-ink-muted">
        {count
          ? `${formatNumber(offset + 1)}–${formatNumber(Math.min(offset + limit, count))} of ${formatNumber(count)}`
          : "0 rows"}
      </p>
      <div className="flex flex-wrap items-center gap-4">
        {onLimit && <RowsPerPage value={limit} onChange={onLimit} />}
        <p className="text-xs font-medium text-ink">
          Page {page} of {pages}
        </p>
        <div className="flex items-center gap-1">
          <IconButton type="button" variant="outline" size="icon-sm" className={nav} onClick={() => go(1)} disabled={page <= 1} label="First page">
            <ChevronsLeft className="size-4" />
          </IconButton>
          <IconButton type="button" variant="outline" size="icon-sm" className={nav} onClick={() => go(page - 1)} disabled={page <= 1} label="Previous page">
            <ChevronLeft className="size-4" />
          </IconButton>
          <IconButton type="button" variant="outline" size="icon-sm" className={nav} onClick={() => go(page + 1)} disabled={page >= pages} label="Next page">
            <ChevronRight className="size-4" />
          </IconButton>
          <IconButton type="button" variant="outline" size="icon-sm" className={nav} onClick={() => go(pages)} disabled={page >= pages} label="Last page">
            <ChevronsRight className="size-4" />
          </IconButton>
        </div>
      </div>
    </div>
  );
}
