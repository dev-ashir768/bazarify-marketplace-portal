"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, RefreshCw } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { portalHref } from "@/config/routes";
import { SyncJobSheet } from "@/features/admin/providers/components/sync-job-sheet";
import { useCan } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { formatNumber, timeAgo } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import {
  getSourceVendor,
  importVendor,
  setVendorStores,
  syncVendor,
  type SourceVendorDetail as Detail,
} from "@/services/sources.service";

function StorePicker({
  vendor,
  selected,
  onToggle,
  disabled,
}: {
  vendor: Detail;
  selected: Set<number>;
  onToggle: (id: number) => void;
  disabled: boolean;
}) {
  if (vendor.stores.length === 0) return <p className="text-sm text-ink-muted">This vendor has no stores on Orio.</p>;
  return (
    <ul className="divide-y divide-border rounded-lg border border-border">
      {vendor.stores.map((s) => (
        <li key={s.id}>
          <label className="flex cursor-pointer items-center gap-3 px-3 py-3 hover:bg-surface">
            <Checkbox checked={selected.has(s.id)} onCheckedChange={() => onToggle(s.id)} disabled={disabled} aria-label={`Sync ${s.name}`} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-sm font-medium">
                {s.name} {s.enabled && <StatusBadge tone="success" label="Syncing" />}
              </p>
              {s.domain && (
                <a
                  href={`https://${s.domain}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 text-xs text-ink-muted hover:text-brand"
                >
                  {s.domain} <ExternalLink className="size-3" />
                </a>
              )}
            </div>
            <div className="text-right text-xs text-ink-muted tabular-nums">
              <p className="text-sm text-ink">{formatNumber(s.product_count)} products</p>
              <p>{formatNumber(s.shipment_count)} shipments</p>
            </div>
          </label>
        </li>
      ))}
    </ul>
  );
}

export function SourceVendorDetail({ sourceId, vendorId }: { sourceId: string; vendorId: string }) {
  const qc = useQueryClient();
  const canManage = useCan("providers:manage");
  const canSync = useCan("providers:sync");
  const [job, setJob] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<number> | null>(null);
  const { data: v, isLoading, error, refetch } = useQuery({
    queryKey: queryKeys.sources.vendor(sourceId, vendorId),
    queryFn: () => getSourceVendor(sourceId, vendorId, true), // fresh store list from Orio
  });

  const enabled = new Set((v?.stores ?? []).filter((s) => s.enabled).map((s) => s.id));
  const selected = picked ?? enabled;
  const toggle = (id: number) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setPicked(next);
  };
  const changed = picked !== null && (picked.size !== enabled.size || [...picked].some((id) => !enabled.has(id)));

  const afterJob = (jobId: string | null, title: string) => {
    qc.invalidateQueries({ queryKey: queryKeys.sources.all });
    qc.invalidateQueries({ queryKey: queryKeys.providers.all });
    setPicked(null);
    toast.add({ title, description: jobId ? "Products are syncing now." : undefined, type: "success" });
    if (jobId) setJob(jobId);
  };
  const onError = (e: unknown) => toast.add({ title: "Action failed", description: toApiError(e).display, type: "error" });

  const doImport = useMutation({
    mutationFn: (body: { delivery_fee: string; name?: string }) =>
      importVendor(sourceId, vendorId, { store_ids: [...selected], delivery_fee: body.delivery_fee, name: body.name }),
    onSuccess: (r) => afterJob(r.job_id, "Vendor imported"),
    onError,
  });
  const saveStores = useMutation({
    mutationFn: () => setVendorStores(sourceId, vendorId, [...selected]),
    onSuccess: (r) => afterJob(r.job_id, "Stores updated"),
    onError,
  });
  const sync = useMutation({ mutationFn: () => syncVendor(sourceId, vendorId), onSuccess: (r) => afterJob(r.job_id, "Sync started"), onError });

  const back = (
    <Link href={portalHref("/providers/sources")} className="mb-3 inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ink">
      <ArrowLeft className="size-4" /> Vendor directory
    </Link>
  );
  if (error) return <div>{back}<QueryError error={error} onRetry={() => refetch()} /></div>;
  if (isLoading || !v)
    return (
      <div className="space-y-4">
        {back}
        <Skeleton className="h-10 w-72" />
        <p className="text-sm text-ink-muted">Loading stores from Orio…</p>
        <Skeleton className="h-40 w-full" />
      </div>
    );
  const imported = !!v.provider;

  return (
    <div className="space-y-6">
      <div>
        {back}
        <PageHeader
          className="mb-0"
          title={
            <span className="flex flex-wrap items-center gap-3">
              {v.name} {imported && <StatusBadge tone="success" label="Imported" />}
            </span>
          }
          description={`${v.external_id} · ${formatNumber(v.store_count)} stores · ${formatNumber(v.product_count)} products · checked ${timeAgo(v.refreshed_at)}`}
          actions={
            imported && (
              <>
                <Button variant="outline" nativeButton={false} render={<Link href={`${portalHref("/providers")}/${v.provider!.id as string}`} />}>
                  Open vendor
                </Button>
                {canSync && (
                  <Button onClick={() => sync.mutate()} disabled={sync.isPending}>
                    <RefreshCw className="size-4" /> Sync now
                  </Button>
                )}
              </>
            )
          }
        />
      </div>

      <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
        <CardHeader>
          <CardTitle className="text-base">Stores</CardTitle>
          <CardDescription>
            {imported
              ? "Ticked stores' products are on Bazarify. Untick a store to take its products down."
              : "Choose which stores' products to bring to Bazarify."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <StorePicker vendor={v} selected={selected} onToggle={toggle} disabled={!canManage} />
          {canManage && imported && (
            <Button onClick={() => saveStores.mutate()} disabled={!changed || saveStores.isPending}>
              Save stores and sync
            </Button>
          )}
        </CardContent>
      </Card>

      {canManage && !imported && (
        <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
          <CardHeader>
            <CardTitle className="text-base">Import vendor</CardTitle>
            <CardDescription>
              Creates the vendor on Bazarify and syncs the ticked stores&apos; products. Orio has no order API yet, so these products
              can&apos;t be checked out until it&apos;s added.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className="grid gap-4 sm:grid-cols-[1fr_200px_auto] sm:items-end"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                doImport.mutate({ delivery_fee: String(f.get("delivery_fee") || "0"), name: String(f.get("name")).trim() || undefined });
              }}
            >
              <div className="grid gap-1.5">
                <Label htmlFor="name">Name on Bazarify</Label>
                <Input id="name" name="name" defaultValue={v.name} maxLength={200} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="delivery_fee">Delivery fee (PKR)</Label>
                <Input id="delivery_fee" name="delivery_fee" type="number" min={0} step="1" defaultValue={0} required />
              </div>
              <Button type="submit" disabled={doImport.isPending || selected.size === 0}>
                Import {selected.size ? `(${selected.size} store${selected.size > 1 ? "s" : ""})` : ""}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
      <SyncJobSheet jobId={job} onOpenChange={(o) => !o && setJob(null)} />
    </div>
  );
}
