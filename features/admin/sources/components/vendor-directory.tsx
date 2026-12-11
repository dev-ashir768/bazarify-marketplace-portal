"use client";

import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, RefreshCw } from "lucide-react";

import { OutlinedInput } from "@/components/shared/outlined-field";
import { SearchFilter, SelectFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { DataTable, type Column } from "@/components/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
  updateSource,
  type Source,
  type SourceVendor,
} from "@/services/sources.service";

import { SourceSetup } from "./source-setup";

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

function TokenDialog({ source, open, onOpenChange }: { source: Source; open: boolean; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: (token: string) => updateSource(source.id, { token }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.sources.all });
      toast.add({ title: "Token updated", description: "Imported vendors use the new token too.", type: "success" });
      onOpenChange(false);
    },
    onError: (e) => toast.add({ title: "Couldn't update", description: toApiError(e).display, type: "error" }),
  });
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) setError(null); onOpenChange(o); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Replace Orio token</DialogTitle>
          <DialogDescription>Updates the directory and every imported Orio vendor.</DialogDescription>
        </DialogHeader>
        <form
          id="token-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const token = String(new FormData(e.currentTarget).get("token") ?? "").trim();
            if (!token) {
              setError("Paste the new Orio API token.");
              return;
            }
            if (token.length < 10) {
              setError("Token looks too short — check you copied the full value.");
              return;
            }
            setError(null);
            save.mutate(token);
          }}
        >
          <OutlinedInput
            id="new-token"
            label="New token"
            name="token"
            type="password"
            autoComplete="off"
            error={error ?? undefined}
            onChange={() => error && setError(null)}
          />
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="token-form" disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Save token"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Directory({ source }: { source: Source }) {
  const url = useUrlState();
  const qc = useQueryClient();
  const canSync = useCan("providers:sync");
  const canManage = useCan("providers:manage");
  const [tokenOpen, setTokenOpen] = useState(false);
  const [waitingSince, setWaitingSince] = useState<string | null>(null);
  const hp = url.get("products") ?? "yes";
  const filters = {
    q: url.get("q"),
    has_products: hp === "all" ? undefined : hp === "yes",
    imported: url.get("imported") === undefined ? undefined : url.get("imported") === "yes",
    limit: LIMIT,
    offset: url.getNumber("offset", 0),
  };
  const vendors = useQuery({
    queryKey: queryKeys.sources.vendors(source.id, filters),
    queryFn: () => listSourceVendors(source.id, filters),
    placeholderData: keepPreviousData,
  });

  // While a refresh runs in the background, poll the source until it reports a newer refresh.
  const refreshing =
    waitingSince !== null && !((source.last_refreshed_at ?? "") > waitingSince) && !source.last_refresh_error;
  useEffect(() => {
    if (!refreshing) return;
    const t = setInterval(() => qc.invalidateQueries({ queryKey: queryKeys.sources.list() }), 4000);
    return () => clearInterval(t);
  }, [refreshing, qc]);
  useEffect(() => {
    if (waitingSince !== null && (source.last_refreshed_at ?? "") > waitingSince) {
      qc.invalidateQueries({ queryKey: ["sources", "vendors"] });
      toast.add({ title: "Vendor list updated", description: `${formatNumber(source.vendor_count)} vendors`, type: "success" });
    }
  }, [source.last_refreshed_at, source.vendor_count, waitingSince, qc]);

  const refresh = useMutation({
    mutationFn: () => refreshSource(source.id),
    onSuccess: () => setWaitingSince(source.last_refreshed_at ?? ""),
    onError: (e) => toast.add({ title: "Couldn't start refresh", description: toApiError(e).display, type: "error" }),
  });

  const filterControls = (
    <>
      <SearchFilter value={filters.q} onChange={(q) => url.set({ q })} placeholder="Vendor, OR-number, store or domain" />
      <SelectFilter
        label="Products"
        allLabel="All vendors"
        value={hp === "all" ? undefined : hp}
        onChange={(v) => url.set({ products: v ?? "all" })}
        options={[
          { value: "yes", label: "With products" },
          { value: "no", label: "Without products" },
        ]}
      />
      <SelectFilter
        label="Imported"
        allLabel="Imported or not"
        value={url.get("imported")}
        onChange={(imported) => url.set({ imported })}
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
            {canManage && (
              <Button variant="outline" onClick={() => setTokenOpen(true)}>
                <KeyRound className="size-4" /> Token
              </Button>
            )}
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
          toolbar={filterControls}
          columns={columns}
          data={vendors.data?.items}
          getRowId={(v) => v.id}
          rowHref={(v) => `${portalHref("/providers/sources")}/${source.id}/vendors/${v.id}`}
          emptyMessage={source.last_refreshed_at ? "No vendors match." : "The vendor list hasn't been loaded yet. Click Refresh list."}
          isLoading={vendors.isLoading}
          isFetching={vendors.isFetching}
          pagination={{ total: vendors.data?.total, limit: LIMIT, offset: filters.offset, onOffset: (offset) => url.set({ offset }, { resetOffset: false }) }}
        />
      )}
      <TokenDialog source={source} open={tokenOpen} onOpenChange={setTokenOpen} />
    </div>
  );
}

export function VendorDirectory() {
  const sources = useQuery({ queryKey: queryKeys.sources.list(), queryFn: listSources });
  const canManage = useCan("providers:manage");
  if (sources.error) return <QueryError error={sources.error} onRetry={() => sources.refetch()} />;
  if (sources.isLoading) return <Skeleton className="h-64 w-full" />;
  const source = sources.data?.[0];
  if (!source) {
    return (
      <div>
        <PageHeader title="Vendor directory" description="Bring vendors from Orio onto Bazarify." />
        {canManage ? <SourceSetup /> : <p className="text-sm text-ink-muted">Orio isn&apos;t connected yet. Ask an admin to connect it.</p>}
      </div>
    );
  }
  return <Directory source={source} />;
}
