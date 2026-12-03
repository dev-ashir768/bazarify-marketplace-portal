import type { CSSProperties } from "react";
import type { Column, RowData } from "@tanstack/react-table";

import { cn } from "@/lib/utils";

import type { dataTableFeatures } from "./data-table-features";

type Features = typeof dataTableFeatures;

export function getPinningStyle<TData extends RowData, TValue>(
  column: Column<Features, TData, TValue>,
  options?: { isHeader?: boolean },
): CSSProperties {
  const pinned = column.getIsPinned();
  const size = column.getSize();

  return {
    width: size,
    minWidth: size,
    maxWidth: size,
    position: pinned ? "sticky" : "relative",
    left: pinned === "start" ? `${column.getStart("start")}px` : undefined,
    right: pinned === "end" ? `${column.getAfter("end")}px` : undefined,
    zIndex: pinned ? (options?.isHeader ? 30 : 20) : options?.isHeader ? 10 : 1,
  };
}

export function getPinningClassName<TData extends RowData, TValue>(
  column: Column<Features, TData, TValue>,
  options?: { isHeader?: boolean; selected?: boolean },
) {
  const pinned = column.getIsPinned();
  const isLastStart = pinned === "start" && column.getIsLastColumn("start");
  const isFirstEnd = pinned === "end" && column.getIsFirstColumn("end");

  return cn(
    pinned && (options?.isHeader ? "bg-surface" : "bg-background"),
    pinned && options?.selected && "bg-sidebar-accent/50",
    isLastStart && "border-r border-border",
    isFirstEnd && "border-l border-border",
  );
}
