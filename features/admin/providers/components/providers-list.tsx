"use client";

import { PeriodPicker } from "@/components/shared/date-range-picker";
import { useQuery } from "@tanstack/react-query";

import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { DataTable, type Column, type DataTableFilterApi } from "@/components/data-table";
import { SelectFilter } from "@/components/shared/filters";
import { StatusBadge } from "@/components/shared/status-badge";
import { portalHref } from "@/config/routes";
import { useCan } from "@/features/auth/hooks/use-session";
import { useUrlState } from "@/hooks/use-url-state";
import { formatNumber, formatPercent, formatPrice, timeAgo } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { getVendorPerformance, type VendorPerformance } from "@/services/orders.service";
import { listProviders, type Provider } from "@/services/providers.service";

type Row = Provider & { perf?: VendorPerformance };


export function ProvidersList() {
  const url = useUrlState();
  const days = url.getNumber("days", 30);
  const canOrders = useCan("orders:read");
  const providers = useQuery({ queryKey: queryKeys.providers.list(), queryFn: listProviders });
  const perf = useQuery({
    queryKey: queryKeys.orders.performance(days),
    queryFn: () => getVendorPerformance(days),
    enabled: canOrders,
  });
  const byId = new Map((perf.data?.vendors ?? []).map((v) => [v.provider_id, v]));
  const status = url.get("status"); // "active" | "inactive" | undefined
  const rows: Row[] | undefined = providers.data
    ?.filter((p) => !status || p.is_active === (status === "active"))
    .map((p) => ({ ...p, perf: byId.get(p.id) }));
  const toolbar = (f: DataTableFilterApi) => (
    <SelectFilter
      label="Status"
      allLabel="All vendors"
      value={f.values.status}
      onChange={(v) => f.set("status", v)}
      options={[
        { value: "active", label: "Active" },
        { value: "inactive", label: "Inactive" },
      ]}
    />
  );

  const columns: Column<Row>[] = [
    {
      key: "name",
      header: "Vendor",
      cell: (p) => (
        <div>
          <p className="font-medium">{p.name}</p>
          <p className="text-xs text-ink-muted">
            {p.code} · {p.adapter_key}
          </p>
        </div>
      ),
    },
    { key: "status", header: "Status", cell: (p) => <StatusBadge status={p.is_active ? "active" : "inactive"} /> },
    {
      key: "orders",
      header: "Checkout",
      cell: (p) => <StatusBadge tone={p.supports_orders ? "success" : "neutral"} label={p.supports_orders ? "Orders on" : "No order API"} />,
    },
    { key: "fee", header: "Delivery fee", align: "right", cell: (p) => formatPrice(p.delivery_fee) },
    { key: "sync", header: "Last full sync", cell: (p) => <span className="text-ink-muted">{timeAgo(p.last_full_sync_at)}</span> },
    ...(canOrders
      ? ([
          { key: "vo", header: "Orders", align: "right", cell: (p) => formatNumber(p.perf?.vendor_orders ?? 0) },
          { key: "dr", header: "Delivered", align: "right", cell: (p) => formatPercent(p.perf?.delivery_rate) },
          {
            key: "err",
            header: "API errors",
            align: "right",
            cell: (p) => <span className={p.perf?.api_error_rate ? "text-sale" : ""}>{formatPercent(p.perf?.api_error_rate)}</span>,
          },
        ] satisfies Column<Row>[])
      : []),
  ];

  return (
    <div>
      <PageHeader
        title="Vendors"
        description="Every vendor (provider) we sync products from and send orders to."
        actions={canOrders && <PeriodPicker days={days} onChange={(d) => url.set({ days: d })} />}
      />
      {providers.error ? (
        <QueryError error={providers.error} onRetry={() => providers.refetch()} />
      ) : (
        <DataTable
          persistKey="providers"
          toolbar={toolbar}
          filterValues={{ status }}
          onApplyFilters={(next) => url.set({ status: next.status })}
          activeFilterCount={status ? 1 : 0}
          columns={columns}
          data={rows}
          getRowId={(p) => p.id}
          rowHref={(p) => `${portalHref("/providers")}/${p.id}`}
          emptyMessage={status ? `No ${status} vendors.` : "No vendors yet. Import one from the vendor directory."}
          isLoading={providers.isLoading}
        />
      )}
    </div>
  );
}
