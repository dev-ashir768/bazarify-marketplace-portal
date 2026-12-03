"use client";

import { Checkbox } from "@/components/ui/checkbox";

import { createAppColumnHelper } from "./data-table-features";

export function createSelectColumn<TData extends { id: string }>() {
  const helper = createAppColumnHelper<TData>();

  return helper.display({
    id: "select",
    size: 48,
    enableSorting: false,
    enableColumnFilter: false,
    enableHiding: false,
    enableResizing: false,
    enablePinning: true,
    header: ({ table }) => (
      <Checkbox
        aria-label="Select all"
        checked={table.getIsAllPageRowsSelected()}
        indeterminate={table.getIsSomePageRowsSelected()}
        onCheckedChange={(checked) =>
          table.toggleAllPageRowsSelected(checked === true)
        }
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        aria-label="Select row"
        checked={row.getIsSelected()}
        disabled={!row.getCanSelect()}
        onCheckedChange={(checked) => row.toggleSelected(checked === true)}
      />
    ),
  });
}
