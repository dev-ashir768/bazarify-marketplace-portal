"use client";

import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { FilterBar, SearchFilter, SelectFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { DataTable, type Column, type DataTableFilterApi } from "@/components/data-table";
import { FloatingSelect } from "@/components/shared/floating-select";
import { StatusBadge } from "@/components/shared/status-badge";
import { Thumb } from "@/components/shared/thumb";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { portalHref } from "@/config/routes";
import { useCan } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { useUrlState } from "@/hooks/use-url-state";
import { formatNumber, formatPrice } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { liveOptions } from "@/lib/filter-options";
import { bulkSetCategory, listProducts, listStores, type AdminProduct } from "@/services/catalog.service";
import { listProviders } from "@/services/providers.service";

import { useCategoryOptions } from "../hooks/use-category-options";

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
            {p.category?.name ?? "Uncategorized"}
            {p.locked_fields.includes("category_id") && " (set by hand)"}
          </p>
        </div>
      </div>
    ),
  },
  { key: "price", header: "Price", align: "right", cell: priceRange, size: 230 },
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

const UNCATEGORIZED = "none";

/** Shown while rows are selected: put them in a category, or back to automatic. */
function BulkCategoryBar({ ids, onDone }: { ids: string[]; onDone: () => void }) {
  const qc = useQueryClient();
  const { options } = useCategoryOptions();
  const [category, setCategory] = useState<string | undefined>();
  const apply = useMutation({
    mutationFn: (categoryId: string | null) => bulkSetCategory(ids, categoryId),
    onSuccess: (r, categoryId) => {
      qc.invalidateQueries({ queryKey: ["catalog", "products"] });
      toast.add({
        title: categoryId ? `${r.updated} product(s) moved` : `${r.updated} product(s) back to automatic`,
        description: categoryId ? "Sync and store defaults won't change them." : "They follow their store's default category again.",
        type: "success",
      });
      setCategory(undefined);
      onDone();
    },
    onError: (e) => toast.add({ title: "Couldn't update", description: toApiError(e).display, type: "error" }),
  });
  return (
    <div className="mb-3 flex flex-col gap-2 rounded-lg border border-primary/30 bg-sidebar-accent/40 p-3 sm:flex-row sm:flex-wrap sm:items-center">
      <p className="text-sm font-medium">{ids.length} selected</p>
      <FloatingSelect
        label="Set category"
        name="bulk-category"
        options={options}
        value={category ?? ""}
        onChange={setCategory}
        portalMenu
        className="w-full"
      />
      <Button disabled={!category || apply.isPending} onClick={() => category && apply.mutate(category)}>
        Apply
      </Button>
      <Button variant="outline" disabled={apply.isPending} onClick={() => apply.mutate(null)}>
        Back to automatic
      </Button>
      <Button variant="ghost" onClick={onDone}>
        Clear selection
      </Button>
    </div>
  );
}

export function ProductsList() {
  const url = useUrlState();
  const canManage = useCan("catalog:manage");
  const [selected, setSelected] = useState<string[]>([]);
  const category = url.get("category");
  const filters = {
    q: url.get("q"),
    status: url.get("status"),
    provider_id: url.get("vendor"),
    store_id: url.get("store"),
    category_id: category && category !== UNCATEGORIZED ? category : undefined,
    uncategorized: category === UNCATEGORIZED || undefined,
    limit: url.getLimit(LIMIT),
    offset: url.getNumber("offset", 0),
  };
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: queryKeys.catalog.products(filters),
    queryFn: () => listProducts(filters),
    placeholderData: keepPreviousData,
  });
  const providers = useQuery({ queryKey: queryKeys.providers.list(), queryFn: listProviders, staleTime: 5 * 60_000 });
  const storeFilter = { limit: 200, offset: 0 };
  const stores = useQuery({ queryKey: queryKeys.catalog.stores(storeFilter), queryFn: () => listStores(storeFilter), staleTime: 5 * 60_000 });
  const { options: categoryOpts } = useCategoryOptions();

  const filterValues = {
    q: filters.q,
    status: filters.status,
    vendor: filters.provider_id,
    store: filters.store_id,
    category,
  };
  const renderFilters = (f: DataTableFilterApi) => (
    <>
      <SearchFilter value={f.values.q} onChange={(q) => f.set("q", q)} placeholder="Title, SKU or barcode" />
      <SelectFilter
        label="Status"
        allLabel="All statuses"
        value={f.values.status}
        onChange={(status) => f.set("status", status)}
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
        value={f.values.vendor}
        onChange={(vendor) => f.set("vendor", vendor)}
        options={liveOptions(providers.data, (p) => p.is_active, f.values.vendor)}
      />
      <SelectFilter
        label="Store"
        allLabel="All stores"
        value={f.values.store}
        onChange={(store) => f.set("store", store)}
        options={liveOptions(stores.data?.items, (s) => s.status === "active", f.values.store)}
      />
      <SelectFilter
        label="Category"
        allLabel="All categories"
        value={f.values.category}
        onChange={(category) => f.set("category", category)}
        options={[{ value: UNCATEGORIZED, label: "Uncategorized" }, ...categoryOpts]}
      />
    </>
  );

  const activeFilterCount = Object.values(filterValues).filter(Boolean).length;

  return (
    <div>
      <PageHeader
        title="Products"
        description="The merged catalog: one product, offers from one or more vendors. Tick products to put them in a category."
      />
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
        <>
          {selected.length > 0 && <BulkCategoryBar ids={selected} onDone={() => setSelected([])} />}
          <DataTable
            persistKey="products"
            selection={canManage ? { selected, onChange: setSelected } : undefined}
            toolbar={renderFilters}
            filterValues={filterValues}
            onApplyFilters={(next) =>
              url.set({
                q: next.q,
                status: next.status,
                vendor: next.vendor,
                store: next.store,
                category: next.category,
              })
            }
            columns={columns}
            data={data?.items}
            getRowId={(p) => p.id}
            rowHref={(p) => `${portalHref("/catalog/products")}/${p.id}`}
            emptyMessage="No products match."
            isLoading={isLoading}
            isFetching={isFetching}
            onRefetch={() => refetch()}
            activeFilterCount={activeFilterCount}
            pagination={{
              total: data?.total,
              limit: filters.limit,
              offset: filters.offset,
              onOffset: (offset) => url.set({ offset }, { resetOffset: false }),
              onLimit: (limit) => url.set({ limit }),
            }}
          />
        </>
      )}
    </div>
  );
}
