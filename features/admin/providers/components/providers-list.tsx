"use client";

import { useQuery } from "@tanstack/react-query";

import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { Segmented } from "@/components/shared/segmented";
import { DataTable, type Column } from "@/components/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { portalHref } from "@/config/routes";
import { useCan } from "@/features/auth/hooks/use-session";
import { useUrlState } from "@/hooks/use-url-state";
import { formatNumber, formatPercent, formatPrice, timeAgo } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { getVendorPerformance, type VendorPerformance } from "@/services/orders.service";
import { listProviders, type Provider } from "@/services/providers.service";

type Row = Provider & { perf?: VendorPerformance };

const DAYS = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
];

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
  const rows: Row[] | undefined = providers.data?.map((p) => ({ ...p, perf: byId.get(p.id) }));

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
        actions={canOrders && <Segmented label="Period" value={days} options={DAYS} onChange={(d) => url.set({ days: d })} />}
      />
      {providers.error ? (
        <QueryError error={providers.error} onRetry={() => providers.refetch()} />
      ) : (
        <DataTable
          persistKey="providers"
          columns={columns}
          data={rows}
          getRowId={(p) => p.id}
          rowHref={(p) => `${portalHref("/providers")}/${p.id}`}
          emptyMessage="No vendors yet. Import one from the vendor directory."
          isLoading={providers.isLoading}
        />
      )}
    </div>
  );
}
