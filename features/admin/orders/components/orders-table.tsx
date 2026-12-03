"use client";

import { Badge } from "@/components/ui/badge";
import {
  DataTable,
  DataTableColumnHeader,
  createAppColumnHelper,
  createSelectColumn,
} from "@/components/data-table";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

import { adminOrders, type AdminOrder } from "../data";

const helper = createAppColumnHelper<AdminOrder>();

const statusStyles: Record<AdminOrder["status"], string> = {
  pending: "bg-amber-50 text-amber-700",
  processing: "bg-sky-50 text-sky-700",
  shipped: "bg-brand/10 text-brand",
  delivered: "bg-success-soft text-success",
  cancelled: "bg-sale-soft text-sale",
};

const paymentStyles: Record<AdminOrder["payment"], string> = {
  paid: "bg-success-soft text-success",
  unpaid: "bg-amber-50 text-amber-700",
  refunded: "bg-sale-soft text-sale",
};

const columns = helper.columns([
  createSelectColumn<AdminOrder>(),
  helper.accessor("orderNumber", {
    header: ({ column }) => (
      <DataTableColumnHeader columnId={column.id} title="Order" />
    ),
    cell: ({ getValue }) => (
      <span className="font-medium text-ink">{getValue()}</span>
    ),
    size: 140,
  }),
  helper.accessor("customer", {
    header: ({ column }) => (
      <DataTableColumnHeader columnId={column.id} title="Customer" />
    ),
    size: 180,
  }),
  helper.accessor("vendor", {
    header: ({ column }) => (
      <DataTableColumnHeader columnId={column.id} title="Vendor" />
    ),
    size: 160,
  }),
  helper.accessor("status", {
    header: ({ column }) => (
      <DataTableColumnHeader columnId={column.id} title="Status" />
    ),
    cell: ({ getValue }) => {
      const status = getValue();
      return (
        <Badge
          variant="secondary"
          className={cn("rounded-md border-0 capitalize", statusStyles[status])}
        >
          {status}
        </Badge>
      );
    },
    size: 130,
  }),
  helper.accessor("payment", {
    header: ({ column }) => (
      <DataTableColumnHeader columnId={column.id} title="Payment" />
    ),
    cell: ({ getValue }) => {
      const payment = getValue();
      return (
        <Badge
          variant="secondary"
          className={cn("rounded-md border-0 capitalize", paymentStyles[payment])}
        >
          {payment}
        </Badge>
      );
    },
    size: 120,
  }),
  helper.accessor("items", {
    header: ({ column }) => (
      <DataTableColumnHeader columnId={column.id} title="Items" />
    ),
    size: 90,
  }),
  helper.accessor("total", {
    header: ({ column }) => (
      <DataTableColumnHeader columnId={column.id} title="Total" />
    ),
    cell: ({ getValue }) => (
      <span className="font-price font-semibold">{formatPrice(getValue())}</span>
    ),
    size: 130,
  }),
  helper.accessor("placedAt", {
    header: ({ column }) => (
      <DataTableColumnHeader columnId={column.id} title="Placed" />
    ),
    cell: ({ getValue }) =>
      new Intl.DateTimeFormat("en-PK", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(getValue())),
    sortFn: "datetime",
    size: 180,
  }),
]);

export function OrdersTable() {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Orders</h1>
        <p className="text-sm text-ink-muted">
          Search, filter, sort, resize, pin, and export marketplace orders.
        </p>
      </div>
      <DataTable
        columns={columns}
        data={adminOrders}
        persistKey="admin-orders"
        getRowId={(row) => row.id}
        searchPlaceholder="Search orders, customers, vendors…"
        exportFilename="bazarify-orders"
      />
    </div>
  );
}
