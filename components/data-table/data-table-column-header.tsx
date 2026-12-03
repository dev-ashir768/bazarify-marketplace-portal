"use client";

import { ArrowDown, ArrowUp } from "lucide-react";

import { cn } from "@/lib/utils";

import { DataTableColumnMenu } from "./data-table-column-menu";
import { useTableContext } from "./data-table-features";

type DataTableColumnHeaderProps = {
  columnId: string;
  title: string;
  className?: string;
  enablePinning?: boolean;
  enableFiltering?: boolean;
};

export function DataTableColumnHeader({
  columnId,
  title,
  className,
  enablePinning = true,
  enableFiltering = true,
}: DataTableColumnHeaderProps) {
  const table = useTableContext();
  const column = table.getColumn(columnId);

  if (!column) return null;

  const sorted = column.getIsSorted();
  const canSort = column.getCanSort();

  return (
    <div className={cn("flex min-w-0 items-center gap-1 pr-2", className)}>
      <button
        type="button"
        className={cn(
          "flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-1 py-1 text-left text-sm font-medium text-ink",
          canSort && "hover:bg-surface",
        )}
        onClick={canSort ? column.getToggleSortingHandler() : undefined}
        disabled={!canSort}
      >
        <span className="truncate">{title}</span>
        {sorted === "asc" ? (
          <ArrowUp className="size-3.5 shrink-0 text-brand" />
        ) : sorted === "desc" ? (
          <ArrowDown className="size-3.5 shrink-0 text-brand" />
        ) : null}
      </button>

      <DataTableColumnMenu
        columnId={columnId}
        title={title}
        enablePinning={enablePinning}
        enableFiltering={enableFiltering}
      />
    </div>
  );
}
