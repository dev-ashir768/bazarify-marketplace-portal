"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { FilterBar, SearchFilter, SelectFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { Pager } from "@/components/shared/pager";
import { QueryError } from "@/components/shared/query-error";
import { ServerTable, type Column } from "@/components/shared/server-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { Thumb } from "@/components/shared/thumb";
import { portalHref } from "@/config/routes";
import { useUrlState } from "@/hooks/use-url-state";
import { formatNumber, formatPrice } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { listProducts, type AdminProduct } from "@/services/catalog.service";
import { listProviders } from "@/services/providers.service";

const LIMIT = 50;

function priceRange(p: AdminProduct) {
  if (!p.min_price) return "—";
  return p.max_price && p.max_price !== p.min_price ? `${formatPrice(p.min_price)} – ${formatPrice(p.max_price)}` : formatPrice(p.min_price);
}

const columns: Column<AdminProduct>[] = [
  {
    key: "title",
    header: "Product",
    cell: (p) => (
      <div className="flex items-center gap-3">
        <Thumb src={p.image_url} />
        <div className="min-w-0">
          <p className="line-clamp-2 max-w-md font-medium">{p.title}</p>
          <p className="text-xs text-ink-muted">
            {[p.brand?.name, p.category?.name].filter(Boolean).join(" · ") || "No brand or category"}
          </p>
        </div>
      </div>
    ),
  },
  { key: "price", header: "Price", align: "right", cell: priceRange },
  { key: "offers", header: "Vendors", align: "right", cell: (p) => formatNumber(p.offer_count) },
  {
    key: "stock",
    header: "Stock",
    cell: (p) => <StatusBadge tone={p.in_stock ? "success" : "neutral"} label={p.in_stock ? "In stock" : "Out of stock"} />,
  },
  {
    key: "status",
    header: "Status",
    cell: (p) => (
      <span className="flex flex-wrap gap-1">
        <StatusBadge status={p.status} />
        {p.locked_fields.length > 0 && <StatusBadge tone="info" label="Edited" />}
      </span>
    ),
  },
];

export function ProductsList() {
  const url = useUrlState();
  const filters = {
    q: url.get("q"),
    status: url.get("status"),
    provider_id: url.get("vendor"),
    limit: LIMIT,
    offset: url.getNumber("offset", 0),
  };
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: queryKeys.catalog.products(filters),
    queryFn: () => listProducts(filters),
    placeholderData: keepPreviousData,
  });
  const providers = useQuery({ queryKey: queryKeys.providers.list(), queryFn: listProviders, staleTime: 5 * 60_000 });

  return (
    <div>
      <PageHeader title="Products" description="The merged catalog: one product, offers from one or more vendors." />
      <FilterBar>
        <SearchFilter value={filters.q} onChange={(q) => url.set({ q })} placeholder="Title, SKU or barcode" />
        <SelectFilter
          label="Status"
          allLabel="All statuses"
          value={filters.status}
          onChange={(status) => url.set({ status })}
          options={[
            { value: "active", label: "Active" },
            { value: "inactive", label: "Inactive (no offers)" },
            { value: "hidden", label: "Hidden by admin" },
            { value: "merged", label: "Merged" },
          ]}
        />
        <SelectFilter
          label="Vendor"
          allLabel="All vendors"
          value={filters.provider_id}
          onChange={(vendor) => url.set({ vendor })}
          options={(providers.data ?? []).map((p) => ({ value: p.id, label: p.name }))}
        />
      </FilterBar>
      {error ? (
        <QueryError error={error} onRetry={() => refetch()} />
      ) : (
        <>
          <ServerTable
            columns={columns}
            rows={data?.items}
            rowKey={(p) => p.id}
            rowHref={(p) => `${portalHref("/catalog/products")}/${p.id}`}
            isLoading={isLoading || isFetching}
            empty="No products match."
          />
          <Pager total={data?.total} limit={LIMIT} offset={filters.offset} onOffset={(offset) => url.set({ offset }, { resetOffset: false })} />
        </>
      )}
    </div>
  );
}
