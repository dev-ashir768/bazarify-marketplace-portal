import type { RowData, Table } from "@tanstack/react-table";

import type { dataTableFeatures } from "./data-table-features";

type Features = typeof dataTableFeatures;

export function getLeafColumnOrder<TData extends RowData>(
  table: Table<Features, TData>,
) {
  const current = table.store.state.columnOrder ?? [];
  if (current.length) return [...current];
  return table.getAllLeafColumns().map((column) => column.id);
}

export function moveColumn<TData extends RowData>(
  table: Table<Features, TData>,
  columnId: string,
  direction: "left" | "right",
) {
  const order = getLeafColumnOrder(table);
  const index = order.indexOf(columnId);
  if (index < 0) return;

  const target = direction === "left" ? index - 1 : index + 1;
  if (target < 0 || target >= order.length) return;
  if (order[target] === "select") return;

  const next = [...order];
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item);
  table.setColumnOrder(next);
}

export function autoSizeColumn<TData extends RowData>(
  table: Table<Features, TData>,
  columnId: string,
) {
  const column = table.getColumn(columnId);
  if (!column) return;

  const header =
    typeof column.columnDef.header === "string"
      ? column.columnDef.header
      : column.id;

  let max = header.length;
  for (const row of table.getCoreRowModel().rows) {
    const value = row.getValue(columnId);
    max = Math.max(max, value == null ? 0 : String(value).length);
  }

  const nextSize = Math.min(Math.max(max * 9 + 48, 96), 420);
  table.setColumnSizing((prev) => ({ ...prev, [columnId]: nextSize }));
}

export function autoSizeAllColumns<TData extends RowData>(
  table: Table<Features, TData>,
) {
  for (const column of table.getAllLeafColumns()) {
    if (column.id === "select") continue;
    if (!column.getCanResize()) continue;
    autoSizeColumn(table, column.id);
  }
}

export function resetColumns<TData extends RowData>(table: Table<Features, TData>) {
  table.resetColumnOrder(true);
  table.resetColumnSizing(true);
  table.resetColumnVisibility(true);
  table.resetColumnPinning(true);
  table.resetSorting(true);
  table.resetColumnFilters(true);
  table.setColumnPinning({ start: ["select"], end: [] });
}
