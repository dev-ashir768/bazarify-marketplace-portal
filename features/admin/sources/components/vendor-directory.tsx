"use client";

import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";

import { SearchFilter, SelectFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { DataTable, type Column, type DataTableFilterApi } from "@/components/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { portalHref } from "@/config/routes";
import { useCan } from "@/features/auth/hooks/use-session";
import { useUrlState } from "@/hooks/use-url-state";
import { toApiError } from "@/lib/api-error";
import { formatNumber, timeAgo } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import {
  listSourceVendors,
  listSources,
  refreshSource,
  type Source,
  type SourceVendor,
} from "@/services/sources.service";

const LIMIT = 50;

const columns: Column<SourceVendor>[] = [
  {
    key: "name",
    header: "Vendor",
    cell: (v) => (
      <div>
        <p className="font-medium">{v.name}</p>
        <p className="text-xs text-ink-muted">{v.external_id}</p>
      </div>
    ),
  },
  { key: "stores", header: "Stores", align: "right", cell: (v) => formatNumber(v.store_count) },
  { key: "products", header: "Products", align: "right", cell: (v) => formatNumber(v.product_count) },
  { key: "shipments", header: "Shipments", align: "right", cell: (v) => formatNumber(v.shipment_count) },
  {
    key: "imported",
    header: "On Bazarify",
    cell: (v) => (v.provider_id ? <StatusBadge tone="success" label="Imported" /> : <span className="text-ink-muted">—</span>),
  },
];

function Directory({ source }: { source: Source }) {
  const url = useUrlState();
  const qc = useQueryClient();
  const canSync = useCan("providers:sync");
  const [waitingSince, setWaitingSince] = useState<string | null>(null);
  const hp = url.get("products") ?? "yes";
  const filters = {
    q: url.get("q"),
    has_products: hp === "all" ? undefined : hp === "yes",
    imported: url.get("imported") === undefined ? undefined : url.get("imported") === "yes",
    limit: url.getLimit(LIMIT),
    offset: url.getNumber("offset", 0),
  };
  const vendors = useQuery({
    queryKey: queryKeys.sources.vendors(source.id, filters),
    queryFn: () => listSourceVendors(source.id, filters),
    placeholderData: keepPreviousData,
  });

  // Poll until last_refreshed_at advances (success) or last_refresh_error is set again (this attempt failed).
  // Prior failures used to block polling via `!last_refresh_error`, so "Refresh list" looked dead after a fail.
  const refreshing =
    waitingSince !== null && !((source.last_refreshed_at ?? "") > waitingSince) && !source.last_refresh_error;
  useEffect(() => {
    if (!refreshing) return;
    const t = setInterval(() => qc.invalidateQueries({ queryKey: queryKeys.sources.list() }), 4000);
    return () => clearInterval(t);
  }, [refreshing, qc]);
  useEffect(() => {
    if (waitingSince === null) return;
    if ((source.last_refreshed_at ?? "") > waitingSince) {
      setWaitingSince(null);
      qc.invalidateQueries({ queryKey: ["sources", "vendors"] });
      toast.add({ title: "Vendor list updated", description: `${formatNumber(source.vendor_count)} vendors`, type: "success" });
    }
  }, [source.last_refreshed_at, source.vendor_count, waitingSince, qc]);
  useEffect(() => {
    if (waitingSince !== null && source.last_refresh_error) setWaitingSince(null);
  }, [source.last_refresh_error, waitingSince]);

  const refresh = useMutation({
    mutationFn: () => refreshSource(source.id),
    onSuccess: () => {
      setWaitingSince(source.last_refreshed_at ?? "");
      // API clears last_refresh_error when the job is queued; update cache so polling starts immediately.
      qc.setQueryData<Source[]>(queryKeys.sources.list(), (prev) =>
        prev?.map((s) => (s.id === source.id ? { ...s, last_refresh_error: null } : s)),
      );
      void qc.invalidateQueries({ queryKey: queryKeys.sources.list() });
    },
    onError: (e) => toast.add({ title: "Couldn't start refresh", description: toApiError(e).display, type: "error" }),
  });

  const filterValues = {
    q: filters.q,
    products: hp === "all" ? undefined : hp,
    imported: url.get("imported"),
  };
  const renderFilters = (f: DataTableFilterApi) => (
    <>
      <SearchFilter value={f.values.q} onChange={(q) => f.set("q", q)} placeholder="Vendor, OR-number, store or domain" />
      <SelectFilter
        label="Products"
        allLabel="All vendors"
        value={f.values.products}
        onChange={(v) => f.set("products", v)}
        options={[
          { value: "yes", label: "With products" },
          { value: "no", label: "Without products" },
        ]}
      />
      <SelectFilter
        label="Imported"
        allLabel="Imported or not"
        value={f.values.imported}
        onChange={(imported) => f.set("imported", imported)}
        options={[
          { value: "yes", label: "Imported" },
          { value: "no", label: "Not imported" },
        ]}
      />
    </>
  );

  return (
    <div>
      <PageHeader
        title="Vendor directory"
        description={
          <>
            {formatNumber(source.vendor_count)} vendors on {source.name} · updated {timeAgo(source.last_refreshed_at)}. Pick a vendor to
            see its stores and bring its products to Bazarify.
          </>
        }
        actions={
          <>
            {canSync && (
              <Button onClick={() => refresh.mutate()} disabled={refreshing || refresh.isPending}>
                <RefreshCw className={refreshing ? "size-4 animate-spin" : "size-4"} /> {refreshing ? "Refreshing…" : "Refresh list"}
              </Button>
            )}
          </>
        }
      />
      {source.last_refresh_error && (
        <p className="mb-3 rounded-md bg-sale-soft px-3 py-2 text-sm text-sale">Last refresh failed: {source.last_refresh_error}</p>
      )}
      {vendors.error ? (
        <QueryError error={vendors.error} onRetry={() => vendors.refetch()} />
      ) : (
        <DataTable
          persistKey="vendor-directory"
          toolbar={renderFilters}
          filterValues={filterValues}
          onApplyFilters={(next) =>
            url.set({
              q: next.q,
              products: next.products ?? "all",
              imported: next.imported,
            })
          }
          columns={columns}
          data={vendors.data?.items}
          getRowId={(v) => v.id}
          rowHref={(v) => `${portalHref("/providers/sources")}/${source.id}/vendors/${v.id}`}
          emptyMessage={source.last_refreshed_at ? "No vendors match." : "The vendor list hasn't been loaded yet. Click Refresh list."}
          isLoading={vendors.isLoading}
          isFetching={vendors.isFetching}
          onRefetch={() => vendors.refetch()}
          activeFilterCount={[filters.q, hp !== "yes" ? hp : undefined, url.get("imported")].filter(Boolean).length}
          pagination={{ total: vendors.data?.total, limit: filters.limit, offset: filters.offset, onOffset: (offset) => url.set({ offset }, { resetOffset: false }), onLimit: (limit) => url.set({ limit }) }}
        />
      )}
    </div>
  );
}

export function VendorDirectory() {
  const sources = useQuery({ queryKey: queryKeys.sources.list(), queryFn: listSources });
  if (sources.error) return <QueryError error={sources.error} onRetry={() => sources.refetch()} />;
  if (sources.isLoading) return <Skeleton className="h-64 w-full" />;
  const source = sources.data?.[0];
  if (!source) {
    return (
      <div>
        <PageHeader title="Vendor directory" description="Bring vendors from Orio onto Bazarify." />
        <p className="max-w-xl rounded-lg bg-surface p-4 text-sm text-ink-muted ring-1 ring-border">
          Orio isn&apos;t connected yet. Set <code className="text-ink">ORIO_API_TOKEN</code> in the API&apos;s <code>.env</code> and
          restart the API and workers; the vendor list then loads by itself.
        </p>
      </div>
    );
  }
  return <Directory source={source} />;
}
