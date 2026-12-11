"use client";

import { useMemo } from "react";
import type { ColumnDef, RowData } from "@tanstack/react-table";

import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import {
  dataTableFeatures,
  useAppTable,
} from "./data-table-features";
import { DataTablePagination } from "./data-table-pagination";
import { DataTableToolbar } from "./data-table-toolbar";
import { getPinningClassName, getPinningStyle } from "./pinning-styles";
import { usePersistedTableState } from "./use-persisted-table-state";

type Features = typeof dataTableFeatures;
// Columns hold mixed value types; TanStack needs `any` here (`unknown` breaks assignability).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyColumn<TData extends RowData> = ColumnDef<Features, TData, any>;

type DataTableProps<TData extends RowData> = {
  columns: AnyColumn<TData>[];
  data: TData[];
  /** Unique key — enables Zustand + localStorage persistence for this table. */
  persistKey?: string;
  getRowId?: (row: TData, index: number) => string;
  searchPlaceholder?: string;
  exportFilename?: string;
  isLoading?: boolean;
  emptyMessage?: string;
  className?: string;
};

function getColumnIds<TData extends RowData>(
  columns: AnyColumn<TData>[],
) {
  return columns
    .map((column) => {
      if ("id" in column && typeof column.id === "string") return column.id;
      if ("accessorKey" in column && typeof column.accessorKey === "string") {
        return column.accessorKey;
      }
      return null;
    })
    .filter((id): id is string => Boolean(id));
}

export function DataTable<TData extends RowData>({
  columns,
  data,
  persistKey,
  getRowId,
  searchPlaceholder,
  exportFilename,
  isLoading = false,
  emptyMessage = "No results found.",
  className,
}: DataTableProps<TData>) {
  const columnOrder = useMemo(() => getColumnIds(columns), [columns]);
  const persisted = usePersistedTableState(persistKey, columnOrder);

  const table = useAppTable({
    data,
    columns,
    getRowId,
    enableColumnResizing: true,
    columnResizeMode: "onChange",
    initialState: persisted.defaults,
    ...(persisted.enabled
      ? {
          state: {
            columnPinning: persisted.state.columnPinning,
            columnFilters: persisted.state.columnFilters,
            columnVisibility: persisted.state.columnVisibility,
            columnOrder: persisted.state.columnOrder,
            columnSizing: persisted.state.columnSizing,
            sorting: persisted.state.sorting,
            pagination: persisted.state.pagination,
            globalFilter: persisted.state.globalFilter,
          },
          onColumnPinningChange: persisted.handlers.onColumnPinningChange,
          onColumnFiltersChange: persisted.handlers.onColumnFiltersChange,
          onColumnVisibilityChange: persisted.handlers.onColumnVisibilityChange,
          onColumnOrderChange: persisted.handlers.onColumnOrderChange,
          onColumnSizingChange: persisted.handlers.onColumnSizingChange,
          onSortingChange: persisted.handlers.onSortingChange,
          onPaginationChange: persisted.handlers.onPaginationChange,
          onGlobalFilterChange: persisted.handlers.onGlobalFilterChange,
        }
      : {}),
    defaultColumn: {
      enableSorting: true,
      enableColumnFilter: true,
      enableHiding: true,
      enableResizing: true,
      minSize: 80,
      size: 160,
    },
  });

  const rows = table.getRowModel().rows;
  const leafColumnCount = table.getVisibleLeafColumns().length;

  return (
    <table.AppTable>
      <div
        className={cn(
          "overflow-hidden rounded-lg border border-border bg-background",
          className,
        )}
      >
        <div className="border-b border-border px-4 py-3">
          <DataTableToolbar
            searchPlaceholder={searchPlaceholder}
            exportFilename={exportFilename}
          />
        </div>

        {/* Single scroll container — nested overflow breaks sticky pinning. */}
        <div className="relative w-full overflow-x-auto">
          <table
            data-slot="table"
            className="w-full min-w-full caption-bottom border-collapse text-sm"
            style={{ width: table.getTotalSize() }}
          >
            <TableHeader className="bg-surface [&_tr]:border-b [&_tr]:border-border">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id} className="hover:bg-transparent">
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      colSpan={header.colSpan}
                      className={cn(
                        "group/th relative h-11 border-b border-border px-3 py-0 text-ink",
                        getPinningClassName(header.column, { isHeader: true }),
                      )}
                      style={getPinningStyle(header.column, { isHeader: true })}
                    >
                      {header.isPlaceholder ? null : (
                        <table.FlexRender header={header} />
                      )}
                      {header.column.getCanResize() ? (
                        <div
                          onMouseDown={header.getResizeHandler()}
                          onTouchStart={header.getResizeHandler()}
                          onDoubleClick={() => header.column.resetSize()}
                          className={cn(
                            "absolute inset-y-0 right-0 z-40 flex w-3 cursor-col-resize touch-none select-none items-center justify-center",
                            "after:pointer-events-none after:absolute after:inset-y-2 after:right-1 after:w-px after:bg-border/80 after:transition-all",
                            "group-hover/th:after:inset-y-1 group-hover/th:after:w-0.5 group-hover/th:after:bg-brand/70",
                            "hover:after:inset-y-0 hover:after:w-0.5 hover:after:bg-brand",
                            header.column.getIsResizing() &&
                              "after:inset-y-0 after:w-0.5 after:bg-brand",
                          )}
                          title="Drag to resize"
                          aria-label="Resize column"
                        />
                      ) : null}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>

            <TableBody>
              {isLoading ? (
                Array.from({ length: 6 }).map((_, index) => (
                  <TableRow key={`skeleton-${index}`} className="hover:bg-transparent">
                    {Array.from({ length: leafColumnCount }).map((__, columnIndex) => (
                      <TableCell key={`${index}-${columnIndex}`} className="px-3 py-3">
                        <Skeleton className="h-4 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : rows.length ? (
                rows.map((row) => {
                  const selected = row.getIsSelected();

                  return (
                    <TableRow
                      key={row.id}
                      data-state={selected ? "selected" : undefined}
                      className="group hover:bg-surface/80 data-[state=selected]:bg-sidebar-accent/50"
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell
                          key={cell.id}
                          className={cn(
                            "border-b border-border px-3 py-3 text-ink",
                            getPinningClassName(cell.column, { selected }),
                            !cell.column.getIsPinned() &&
                              "group-hover:bg-surface/80 group-data-[state=selected]:bg-sidebar-accent/50",
                            cell.column.getIsPinned() &&
                              "group-hover:bg-surface group-data-[state=selected]:bg-sidebar-accent",
                          )}
                          style={getPinningStyle(cell.column)}
                        >
                          <table.FlexRender cell={cell} />
                        </TableCell>
                      ))}
                    </TableRow>
                  );
                })
              ) : (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={Math.max(leafColumnCount, 1)}
                    className="h-28 px-3 text-center text-sm text-ink-muted"
                  >
                    {emptyMessage}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </table>
        </div>

        <DataTablePagination />
      </div>
    </table.AppTable>
  );
}
