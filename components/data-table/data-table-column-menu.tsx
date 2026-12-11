"use client";

import { useState } from "react";
import {
  ArrowDownAZ,
  ArrowLeft,
  ArrowRight,
  ArrowUpAZ,
  Columns3,
  Filter,
  MoreVertical,
  Pin,
  RotateCcw,
  Scaling,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

import {
  autoSizeAllColumns,
  autoSizeColumn,
  moveColumn,
  resetColumns,
} from "./column-utils";
import { useTableContext } from "./data-table-features";

type DataTableColumnMenuProps = {
  columnId: string;
  title: string;
  enableFiltering?: boolean;
  enablePinning?: boolean;
};

export function DataTableColumnMenu({
  columnId,
  title,
  enableFiltering = true,
  enablePinning = true,
}: DataTableColumnMenuProps) {
  const table = useTableContext();
  const column = table.getColumn(columnId);
  const [showFilter, setShowFilter] = useState(false);

  if (!column) return null;

  const sorted = column.getIsSorted();
  const pinned = column.getIsPinned();
  const canSort = column.getCanSort();
  const canFilter = enableFiltering && column.getCanFilter();
  const canPin = enablePinning && column.getCanPin();
  const order = table.state.columnOrder.length
    ? table.state.columnOrder.filter((id) => id !== "select")
    : table
        .getAllLeafColumns()
        .map((item) => item.id)
        .filter((id) => id !== "select");
  const index = order.indexOf(columnId);
  const pinValue = pinned === false ? "none" : pinned;

  return (
    <DropdownMenu
      onOpenChange={(next) => {
        if (!next) setShowFilter(false);
      }}
    >
      <Tooltip>
        <TooltipTrigger
          render={
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="size-7 shrink-0 rounded-lg text-ink-muted hover:bg-surface hover:text-ink"
                  aria-label={`${title} column menu`}
                />
              }
            />
          }
        >
          <MoreVertical className="size-4" />
        </TooltipTrigger>
        <TooltipContent>Sort, filter, pin or hide</TooltipContent>
      </Tooltip>

      <DropdownMenuContent
        align="end"
        side="bottom"
        sideOffset={6}
        className="w-56 min-w-56"
      >
        {canSort ? (
          <DropdownMenuGroup>
            <DropdownMenuItem
              onClick={() => column.toggleSorting(false)}
            >
              <ArrowUpAZ />
              Sort Ascending
              {sorted === "asc" ? (
                <span className="ml-auto text-xs text-brand">✓</span>
              ) : null}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => column.toggleSorting(true)}
            >
              <ArrowDownAZ />
              Sort Descending
              {sorted === "desc" ? (
                <span className="ml-auto text-xs text-brand">✓</span>
              ) : null}
            </DropdownMenuItem>
            {sorted ? (
              <DropdownMenuItem onClick={() => column.clearSorting()}>
                Clear Sort
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuSeparator />
          </DropdownMenuGroup>
        ) : null}

        {canPin ? (
          <>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <Pin />
                Pin Column
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="min-w-36">
                <DropdownMenuRadioGroup
                  value={pinValue}
                  onValueChange={(value) => {
                    if (value === "none") column.pin(false);
                    else if (value === "start" || value === "end") {
                      column.pin(value);
                    }
                  }}
                >
                  <DropdownMenuRadioItem value="none">No Pin</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="start">Pin Left</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="end">Pin Right</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
          </>
        ) : null}

        {canFilter ? (
          <>
            <DropdownMenuItem
              onClick={(event) => {
                event.preventDefault();
                setShowFilter((value) => !value);
              }}
            >
              <Filter />
              Filter
            </DropdownMenuItem>
            {showFilter ? (
              <div className="px-1.5 pb-1.5" onKeyDown={(e) => e.stopPropagation()}>
                <Input
                  autoFocus
                  value={(column.getFilterValue() as string) ?? ""}
                  onChange={(event) => column.setFilterValue(event.target.value)}
                  placeholder={`Filter ${title.toLowerCase()}…`}
                  className="h-8 rounded-lg"
                />
              </div>
            ) : null}
            <DropdownMenuSeparator />
          </>
        ) : null}

        <DropdownMenuItem onClick={() => autoSizeColumn(table, columnId)}>
          <Scaling />
          Autosize This Column
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => autoSizeAllColumns(table)}>
          <Scaling />
          Autosize All Columns
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          disabled={index <= 0}
          onClick={() => moveColumn(table, columnId, "left")}
        >
          <ArrowLeft />
          Move Left
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={index < 0 || index >= order.length - 1}
          onClick={() => moveColumn(table, columnId, "right")}
        >
          <ArrowRight />
          Move Right
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Columns3 />
            Choose Columns
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="max-h-64 min-w-44 overflow-y-auto">
            {table
              .getAllColumns()
              .filter((item) => item.getCanHide())
              .map((item) => (
                <DropdownMenuCheckboxItem
                  key={item.id}
                  checked={item.getIsVisible()}
                  onCheckedChange={() => item.toggleVisibility()}
                  onClick={(event) => event.preventDefault()}
                >
                  {typeof item.columnDef.header === "string"
                    ? item.columnDef.header
                    : item.id}
                </DropdownMenuCheckboxItem>
              ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuItem onClick={() => resetColumns(table)}>
          <RotateCcw />
          Reset Columns
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
