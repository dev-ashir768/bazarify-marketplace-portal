"use client";

import type { ColumnDef, RowData } from "@tanstack/react-table";

import { cn } from "@/lib/utils";

import { DataTableColumnHeader } from "./data-table-column-header";
import type { dataTableFeatures } from "./data-table-features";

/**
 * Compact column definition used across the portal: a header and a cell renderer. `value` is the
 * plain value behind the cell, used for sorting and CSV export; when it's left out, the row's
 * field named `key` is used if it holds a plain value.
 */
export type Column<T> = {
  key: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  value?: (row: T) => string | number | boolean | null | undefined;
  className?: string;
  align?: "left" | "right";
  size?: number;
};

// Columns hold mixed value types; TanStack needs `any` here (`unknown` breaks assignability).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyColumn<TData extends RowData> = ColumnDef<typeof dataTableFeatures, TData, any>;

export type ColumnMetaInfo = { title?: string; align?: "left" | "right"; className?: string };

function plain(value: unknown) {
  return value == null || ["string", "number", "boolean"].includes(typeof value) ? value : undefined;
}

/** Simple columns -> TanStack column defs with the DataTable header (sort + column menu). */
export function toColumnDefs<TData extends RowData>(
  columns: Column<TData>[],
  { serverMode, compact = false }: { serverMode: boolean; compact?: boolean },
): AnyColumn<TData>[] {
  return columns.map((c, index) => {
    const title = typeof c.header === "string" ? c.header : undefined;
    const accessor = (row: TData) =>
      c.value ? c.value(row) : plain((row as Record<string, unknown>)[c.key]);
    // Sorting a single API page would be misleading, so server-paged tables don't sort.
    const sortable = !serverMode && !compact;
    return {
      id: c.key,
      accessorFn: accessor,
      // The first column usually names the row (product, store, user…): give it room.
      size: c.size ?? (index === 0 ? 300 : 170),
      enableSorting: sortable,
      enableColumnFilter: false,
      meta: { title, align: c.align, className: c.className } satisfies ColumnMetaInfo,
      header: () =>
        title && !compact ? (
          <DataTableColumnHeader
            columnId={c.key}
            title={title}
            enableFiltering={false}
            className={c.align === "right" ? "justify-end" : undefined}
          />
        ) : (
          <span className={cn("block px-1 text-sm font-medium text-ink", c.align === "right" && "text-right")}>{c.header}</span>
        ),
      cell: ({ row }) => (
        <div className={cn("min-w-0 break-words", c.align === "right" && "text-right tabular-nums", c.className)}>
          {c.cell(row.original)}
        </div>
      ),
    } as AnyColumn<TData>;
  });
}
