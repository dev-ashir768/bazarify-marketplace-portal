"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import type { RowData } from "@tanstack/react-table";

import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { useAppTable } from "./data-table-features";
import { DataTablePagination, type ServerPagination } from "./data-table-pagination";
import {
  DataTableToolbar,
  type DataTableFilterApi,
  type DataTableFilterValues,
} from "./data-table-toolbar";
import { getPinningClassName, getPinningStyle } from "./pinning-styles";
import { createSelectColumn } from "./data-table-select-column";
import { toColumnDefs, type AnyColumn, type Column } from "./simple-columns";
import { usePersistedTableState } from "./use-persisted-table-state";

type DataTableProps<TData extends RowData> = {
  /** The portal's compact column definitions (header + cell). */
  columns?: Column<TData>[];
  /** Raw TanStack column defs, for tables that need column filters or custom headers. */
  columnDefs?: AnyColumn<TData>[];
  data: TData[] | undefined;
  /** Unique key — enables Zustand + localStorage persistence for this table. */
  persistKey?: string;
  getRowId?: (row: TData, index: number) => string;
  /**
   * The API pages this table (limit/offset): the footer pages through the API instead of the
   * loaded rows, and sorting/column filters are off (they would only apply to one page).
   */
  pagination?: ServerPagination;
  /** Filters for this table, shown in a sheet behind the filter icon. */
  toolbar?: React.ReactNode | ((api: DataTableFilterApi) => React.ReactNode);
  /** Committed filter values; paired with `onApplyFilters` for draft Apply / Cancel. */
  filterValues?: DataTableFilterValues;
  /** Commit draft filters from the sheet Apply button. */
  onApplyFilters?: (values: DataTableFilterValues) => void;
  searchPlaceholder?: string;
  exportFilename?: string;
  /** Small embedded table: no toolbar, no footer, every row shown. */
  compact?: boolean;
  /** Client-side page size when the table holds all rows itself. */
  pageSize?: number;
  onRowClick?: (row: TData) => void;
  rowHref?: (row: TData) => string;
  isLoading?: boolean;
  /** Refetching with rows already shown: they dim instead of turning into skeletons. */
  isFetching?: boolean;
  /** Wired to the toolbar refresh icon (TanStack `refetch`). */
  onRefetch?: () => void;
  /** Active filter count shown on the filter icon badge. */
  activeFilterCount?: number;
  emptyMessage?: React.ReactNode;
  className?: string;
  /** Checkbox column; selected row ids (from getRowId) are owned by the caller. */
  selection?: { selected: string[]; onChange: (ids: string[]) => void };
};

const INTERACTIVE = "a,button,input,select,textarea,label,[role=checkbox],[role=switch],[data-no-row-click]";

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
  columns: simpleColumns,
  columnDefs,
  data: dataProp,
  persistKey,
  getRowId,
  pagination: server,
  toolbar,
  filterValues,
  onApplyFilters,
  searchPlaceholder,
  exportFilename,
  compact = false,
  pageSize = 20,
  onRowClick,
  rowHref,
  isLoading = false,
  isFetching = false,
  onRefetch,
  activeFilterCount,
  emptyMessage = "No results found.",
  className,
  selection,
}: DataTableProps<TData>) {
  const router = useRouter();
  const serverMode = Boolean(server);
  const selectable = Boolean(selection);
  const columns = useMemo<AnyColumn<TData>[]>(() => {
    const base = columnDefs ?? toColumnDefs(simpleColumns ?? [], { serverMode, compact });
    return selectable ? [createSelectColumn() as unknown as AnyColumn<TData>, ...base] : base;
  }, [columnDefs, simpleColumns, serverMode, compact, selectable]);
  const rowSelection = useMemo(
    () => Object.fromEntries((selection?.selected ?? []).map((id) => [id, true as const])),
    [selection?.selected],
  );
  const selState = selection ? { rowSelection } : {};
  const data = useMemo(() => dataProp ?? [], [dataProp]);
  const columnOrder = useMemo(() => getColumnIds(columns), [columns]);
  const persisted = usePersistedTableState(persistKey, columnOrder);

  // Server paging: the page comes from offset/limit; client paging: from the persisted state.
  const paginationState = server
    ? { pageIndex: Math.floor(server.offset / server.limit), pageSize: server.limit }
    : compact
      ? { pageIndex: 0, pageSize: Math.max(data.length, 1) }
      : persisted.enabled
        ? persisted.state.pagination
        : undefined;

  const table = useAppTable({
    data,
    columns,
    getRowId,
    manualPagination: serverMode,
    rowCount: server?.total ?? undefined,
    manualSorting: serverMode,
    enableColumnResizing: !compact,
    columnResizeMode: "onChange",
    initialState: { ...persisted.defaults, pagination: { pageIndex: 0, pageSize } },
    ...(persisted.enabled
      ? {
          state: {
            ...selState,
            columnPinning: persisted.state.columnPinning,
            columnFilters: persisted.state.columnFilters,
            columnVisibility: persisted.state.columnVisibility,
            columnOrder: persisted.state.columnOrder,
            columnSizing: persisted.state.columnSizing,
            sorting: persisted.state.sorting,
            pagination: paginationState ?? persisted.state.pagination,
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
      : paginationState
        ? { state: { pagination: paginationState, ...selState } }
        : selection
          ? { state: selState }
          : {}),
    enableRowSelection: selectable,
    onRowSelectionChange: (updater) => {
      if (!selection) return;
      const next = typeof updater === "function" ? updater(rowSelection) : updater;
      selection.onChange(Object.keys(next));
    },
    defaultColumn: {
      enableSorting: !serverMode,
      enableColumnFilter: !serverMode,
      enableHiding: true,
      enableResizing: true,
      minSize: 80,
      size: 160,
    },
  });

  const rows = table.getRowModel().rows;
  const leafColumnCount = table.getVisibleLeafColumns().length;
  const showSkeleton = isLoading && !dataProp?.length;
  const rowAction = (row: TData) => {
    const href = rowHref?.(row);
    if (href) return () => router.push(href);
    if (onRowClick) return () => onRowClick(row);
    return undefined;
  };

  return (
    <table.AppTable>
      <div
        className={cn(
          "overflow-hidden rounded-lg border border-border bg-background",
          className,
        )}
      >
        {!compact && (
          <div className="border-b border-border px-4 py-3">
            <DataTableToolbar
              filters={toolbar}
              filterValues={filterValues}
              onApplyFilters={onApplyFilters}
              showSearch={!serverMode && !toolbar}
              searchPlaceholder={searchPlaceholder}
              exportFilename={exportFilename ?? persistKey}
              onRefetch={onRefetch}
              isFetching={isFetching}
              activeFilterCount={activeFilterCount}
            />
          </div>
        )}

        {/* Single scroll container — nested overflow breaks sticky pinning. */}
        <div className="relative w-full overflow-x-auto">
          <table
            data-slot="table"
            className="w-full min-w-full caption-bottom border-collapse text-sm"
            style={compact ? undefined : { width: table.getTotalSize() }}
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
                      style={compact ? undefined : getPinningStyle(header.column, { isHeader: true })}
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
              {showSkeleton ? (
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
                  const action = rowAction(row.original);

                  return (
                    <TableRow
                      key={row.id}
                      data-state={selected ? "selected" : undefined}
                      className={cn(
                        "group hover:bg-surface/80 data-[state=selected]:bg-sidebar-accent/50",
                        action && "cursor-pointer",
                        isFetching && "opacity-60",
                      )}
                      onClick={
                        action
                          ? (event) => {
                              // Buttons, links and toggles inside a cell do their own thing.
                              if ((event.target as HTMLElement).closest(INTERACTIVE)) return;
                              action();
                            }
                          : undefined
                      }
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell
                          key={cell.id}
                          className={cn(
                            "overflow-hidden border-b border-border px-3 py-3 text-ink",
                            getPinningClassName(cell.column, { selected }),
                            !cell.column.getIsPinned() &&
                              "group-hover:bg-surface/80 group-data-[state=selected]:bg-sidebar-accent/50",
                            cell.column.getIsPinned() &&
                              "group-hover:bg-surface group-data-[state=selected]:bg-sidebar-accent",
                          )}
                          style={compact ? undefined : getPinningStyle(cell.column)}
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

        {!compact && <DataTablePagination server={server} />}
      </div>
    </table.AppTable>
  );
}
