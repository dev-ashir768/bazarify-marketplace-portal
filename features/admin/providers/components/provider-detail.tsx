"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, RefreshCw } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { portalHref } from "@/config/routes";
import { useCan } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { formatNumber, formatPercent, formatPrice, humanize, timeAgo } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { getVendorPerformance } from "@/services/orders.service";
import { getProvider, startSync, updateProvider, type Provider } from "@/services/providers.service";

import { SyncJobSheet } from "./sync-job-sheet";
import { SyncJobsTable } from "./sync-jobs-table";

function SettingsCard({ p }: { p: Provider }) {
  const qc = useQueryClient();
  const canManage = useCan("providers:manage");
  const save = useMutation({
    mutationFn: (body: Parameters<typeof updateProvider>[1]) => updateProvider(p.id, body),
    onSuccess: (updated) => {
      qc.setQueryData(queryKeys.providers.detail(p.id), updated);
      qc.invalidateQueries({ queryKey: queryKeys.providers.list() });
      toast.add({ title: "Vendor settings saved", type: "success" });
    },
    onError: (e) => toast.add({ title: "Couldn't save", description: toApiError(e).fields[0]?.message ?? toApiError(e).display, type: "error" }),
  });

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    save.mutate({
      name: String(f.get("name")).trim(),
      delivery_fee: String(f.get("delivery_fee")),
      sync_interval_minutes: Number(f.get("sync_interval_minutes")),
      full_sync_interval_hours: Number(f.get("full_sync_interval_hours")),
    });
  }

  return (
    <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
      <CardHeader className="flex flex-row items-start justify-between gap-3 pb-2">
        <div>
          <CardTitle className="text-base">Settings</CardTitle>
          <CardDescription>Inactive vendors stop syncing and their products leave the site.</CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor="active" className="text-sm">Active</Label>
          <Switch
            id="active"
            checked={p.is_active}
            disabled={!canManage || save.isPending}
            onCheckedChange={(v) => save.mutate({ is_active: v })}
          />
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
          <fieldset disabled={!canManage} className="contents">
            <div className="grid gap-1.5 sm:col-span-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" defaultValue={p.name} required maxLength={200} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="delivery_fee">Delivery fee (PKR, per order)</Label>
              <Input id="delivery_fee" name="delivery_fee" type="number" min={0} step="1" defaultValue={Number(p.delivery_fee)} required />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="sync_interval_minutes">Sync every (minutes)</Label>
              <Input id="sync_interval_minutes" name="sync_interval_minutes" type="number" min={5} defaultValue={p.sync_interval_minutes} required />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="full_sync_interval_hours">Full sync every (hours)</Label>
              <Input id="full_sync_interval_hours" name="full_sync_interval_hours" type="number" min={1} defaultValue={p.full_sync_interval_hours} required />
            </div>
            <div className="flex items-end">
              {canManage && (
                <Button type="submit" disabled={save.isPending}>
                  Save settings
                </Button>
              )}
            </div>
          </fieldset>
        </form>
      </CardContent>
    </Card>
  );
}

export function ProviderDetail({ id }: { id: string }) {
  const qc = useQueryClient();
  const canSync = useCan("providers:sync");
  const canOrders = useCan("orders:read");
  const [job, setJob] = useState<string | null>(null);
  const [offset, setOffset] = useState(0);
  const { data: p, isLoading, error, refetch } = useQuery({ queryKey: queryKeys.providers.detail(id), queryFn: () => getProvider(id) });
  const perf = useQuery({
    queryKey: queryKeys.orders.performance(30, id),
    queryFn: () => getVendorPerformance(30, id),
    enabled: canOrders,
  });
  const sync = useMutation({
    mutationFn: () => startSync(id, "full"),
    onSuccess: (j) => {
      qc.invalidateQueries({ queryKey: ["providers", "jobs"] });
      setJob(j.id);
    },
    onError: (e) => toast.add({ title: "Couldn't start sync", description: toApiError(e).display, type: "error" }),
  });

  const back = (
    <Link href={portalHref("/providers")} className="mb-3 inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ink">
      <ArrowLeft className="size-4" /> Vendors
    </Link>
  );
  if (error) return <div>{back}<QueryError error={error} onRetry={() => refetch()} /></div>;
  if (isLoading || !p) return <div className="space-y-4">{back}<Skeleton className="h-10 w-72" /><Skeleton className="h-64 w-full" /></div>;
  const v = perf.data?.vendors[0];

  return (
    <div className="space-y-6">
      <div>
        {back}
        <PageHeader
          className="mb-0"
          title={
            <span className="flex flex-wrap items-center gap-3">
              {p.name}
              <StatusBadge status={p.is_active ? "active" : "inactive"} />
              {!p.supports_orders && <StatusBadge tone="warning" label="No order API: checkout off" />}
            </span>
          }
          description={`${p.code} · ${p.adapter_key} · last full sync ${timeAgo(p.last_full_sync_at)}`}
          actions={
            canSync && (
              <Button onClick={() => sync.mutate()} disabled={sync.isPending || !p.is_active}>
                <RefreshCw className={sync.isPending ? "size-4 animate-spin" : "size-4"} /> Sync now
              </Button>
            )
          }
        />
      </div>
      {canOrders && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard loading={perf.isLoading} label="Orders (30 days)" value={formatNumber(v?.vendor_orders ?? 0)} hint={`${formatPrice(v?.cod_collected ?? 0)} COD collected`} href={`${portalHref("/orders")}?vendor=${p.id}`} />
          <StatCard loading={perf.isLoading} label="Delivered" value={formatPercent(v?.delivery_rate)} hint={`cancelled ${formatPercent(v?.cancel_rate)} · returned ${formatPercent(v?.return_rate)}`} />
          <StatCard
            loading={perf.isLoading}
            label="Speed"
            value={v?.avg_hours_to_deliver != null ? `${v.avg_hours_to_deliver} h` : "—"}
            hint={`to deliver · ${v?.avg_minutes_to_confirm != null ? `${v.avg_minutes_to_confirm} min` : "—"} to confirm`}
          />
          <StatCard
            loading={perf.isLoading}
            label="Order API errors"
            value={formatPercent(v?.api_error_rate)}
            alert={!!v?.api_error_rate}
            hint={`${formatNumber(v?.api_calls ?? 0)} calls · p95 ${v?.api_p95_ms ?? "—"} ms`}
          />
        </div>
      )}
      {v && Object.keys(v.cancel_reasons).length > 0 && (
        <p className="text-sm text-ink-muted">
          Cancel/return reasons: {Object.entries(v.cancel_reasons).map(([r, n]) => `${humanize(r)} ×${n}`).join(" · ")}
        </p>
      )}
      <SettingsCard key={p.updated_at} p={p} />
      <div>
        <h2 className="mb-3 text-base font-semibold">Syncs</h2>
        <SyncJobsTable providerId={id} offset={offset} onOffset={setOffset} onOpen={setJob} />
      </div>
      <SyncJobSheet jobId={job} onOpenChange={(o) => !o && setJob(null)} />
    </div>
  );
}
