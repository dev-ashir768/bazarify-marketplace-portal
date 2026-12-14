"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { FilterBar, SearchFilter, SelectFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { DataTable, type Column, type DataTableFilterApi } from "@/components/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { portalHref } from "@/config/routes";
import { useUrlState } from "@/hooks/use-url-state";
import { formatDateTime, formatPrice, humanize } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { listOrders, type OrderListItem } from "@/services/orders.service";
import { listProviders } from "@/services/providers.service";

const STATUSES = [
  "action_required",
  "placed",
  "processing",
  "partially_shipped",
  "shipped",
  "partially_delivered",
  "delivered",
  "cancelled",
];
const LIMIT = 25;

const columns: Column<OrderListItem>[] = [
  { key: "number", header: "Order", cell: (o) => <span className="font-medium">{o.number}</span> },
  {
    key: "customer",
    header: "Customer",
    cell: (o) => (
      <div className="min-w-0">
        <p className="truncate">{o.customer_name}</p>
        <p className="text-xs text-ink-muted">{o.customer_phone}</p>
      </div>
    ),
  },
  { key: "city", header: "City", cell: (o) => o.city },
  { key: "status", header: "Status", cell: (o) => <StatusBadge status={o.status} /> },
  { key: "total", header: "Total", align: "right", cell: (o) => formatPrice(o.grand_total) },
  { key: "created", header: "Placed", cell: (o) => <span className="text-ink-muted">{formatDateTime(o.created_at)}</span> },
];

export function OrdersList() {
  const url = useUrlState();
  const filters = {
    q: url.get("q"),
    status: url.get("status"),
    provider_id: url.get("vendor"),
    limit: url.getLimit(LIMIT),
    offset: url.getNumber("offset", 0),
  };
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: queryKeys.orders.list(filters),
    queryFn: () => listOrders(filters),
    placeholderData: keepPreviousData,
  });
  const providers = useQuery({ queryKey: queryKeys.providers.list(), queryFn: listProviders, staleTime: 5 * 60_000 });

  const filterValues = { q: filters.q, status: filters.status, vendor: filters.provider_id };
  const renderFilters = (f: DataTableFilterApi) => (
    <>
      <SearchFilter value={f.values.q} onChange={(q) => f.set("q", q)} placeholder="Order number, phone or name" />
      <SelectFilter
        label="Status"
        allLabel="All statuses"
        value={f.values.status}
        onChange={(status) => f.set("status", status)}
        options={STATUSES.map((s) => ({ value: s, label: humanize(s) }))}
      />
      <SelectFilter
        label="Vendor"
        allLabel="All vendors"
        value={f.values.vendor}
        onChange={(vendor) => f.set("vendor", vendor)}
        options={(providers.data ?? []).map((p) => ({ value: p.id, label: p.name }))}
      />
    </>
  );

  return (
    <div>
      <PageHeader title="Orders" description="Every checkout, split into one order per vendor (cash on delivery)." />
      {error ? (
        <>
          <FilterBar>
            {renderFilters({
              values: filterValues,
              set: (key, value) => url.set({ [key]: value }),
            })}
          </FilterBar>
          <QueryError error={error} onRetry={() => refetch()} />
        </>
      ) : (
        <DataTable
          persistKey="orders"
          toolbar={renderFilters}
          filterValues={filterValues}
          onApplyFilters={(next) => url.set({ q: next.q, status: next.status, vendor: next.vendor })}
          columns={columns}
          data={data?.items}
          getRowId={(o) => o.id}
          rowHref={(o) => `${portalHref("/orders")}/${o.id}`}
          emptyMessage={filters.q || filters.status || filters.provider_id ? "No orders match these filters." : "No orders yet."}
          isLoading={isLoading}
          isFetching={isFetching}
          onRefetch={() => refetch()}
          activeFilterCount={[filters.q, filters.status, filters.provider_id].filter(Boolean).length}
          pagination={{ total: data?.total, limit: filters.limit, offset: filters.offset, onOffset: (offset) => url.set({ offset }, { resetOffset: false }), onLimit: (limit) => url.set({ limit }) }}
        />
      )}
    </div>
  );
}
