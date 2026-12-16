"use client";

import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { DataTable } from "@/components/data-table";
import { StatusBadge, type Tone } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber, humanize, timeAgo } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { getHealth, getRetention } from "@/services/system.service";

import { SearchIndexCard } from "./search-index-card";

const card = "rounded-2xl border-0 shadow-sm ring-1 ring-border/60";
const tone = (s: string | undefined): Tone => (s === "critical" || s === "red" ? "danger" : s === "warning" || s === "yellow" ? "warning" : "success");

type Db = { size_bytes?: number; largest_tables?: { table: string; bytes: number; rows: number }[]; error?: string };
type Redis = { used_memory?: string; queue_lengths?: Record<string, number>; error?: string };
type Search = { cluster_status?: string; disk_used_pct?: number; disk_status?: string; error?: string };
type Jobs = { last_runs?: Record<string, { status: string; rows: number; finished_at: string | null }>; last_successful_sync?: string | null; error?: string };

/** Same shape as the loaded page: disk cards, three info cards, the database table. */
function HealthSkeleton() {
  const lines = (n: number) =>
    Array.from({ length: n }).map((_, i) => (
      <div key={i} className="flex justify-between">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-16" />
      </div>
    ));
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i} className={card}>
            <CardContent className="space-y-3">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-2 w-full rounded-full" />
              <Skeleton className="h-3 w-48" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {["Queues (Redis)", "Search (OpenSearch)", "Background jobs"].map((t) => (
          <Card key={t} className={card}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{t}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">{lines(4)}</CardContent>
          </Card>
        ))}
      </div>
      <Card className={card}>
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </CardContent>
      </Card>
    </>
  );
}

export function HealthView() {
  const health = useQuery({ queryKey: queryKeys.system.health(), queryFn: getHealth, refetchInterval: 60_000 });
  const retention = useQuery({ queryKey: queryKeys.system.retention(), queryFn: getRetention });
  const h = health.data;
  const db = h?.database as Db | undefined;
  const redis = h?.redis as Redis | undefined;
  const search = h?.search as Search | undefined;
  const jobs = h?.jobs as Jobs | undefined;
  const mb = (b?: number) => (b == null ? "—" : `${(b / 1024 ** 2).toFixed(1)} MB`);

  return (
    <div className="space-y-4">
      <PageHeader
        className="mb-2"
        title={
          <span className="flex items-center gap-3">
            System health {h && <StatusBadge tone={tone(h.status as string)} label={String(h.status)} />}
          </span>
        }
        description={h ? `Version ${h.version} · refreshes every minute` : "Server, database, queues and search"}
        actions={
          <Button variant="outline" onClick={() => health.refetch()} disabled={health.isFetching}>
            <RefreshCw className={health.isFetching ? "size-4 animate-spin" : "size-4"} /> Refresh
          </Button>
        }
      />
      {health.error && <QueryError error={health.error} onRetry={() => health.refetch()} />}
      {!h && !health.error && <HealthSkeleton />}
      {h && (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {h.disk.map((d) => (
              <Card key={d.name} className={card}>
                <CardContent className="space-y-2">
                  <p className="flex items-center justify-between text-sm text-ink-muted">
                    Disk · {humanize(d.name)} <StatusBadge tone={tone(d.status)} label={d.status} />
                  </p>
                  <p className="font-price text-2xl font-semibold">{d.used_pct}%</p>
                  <div className="h-2 rounded-full bg-surface">
                    <div className={`h-2 rounded-full ${d.status === "ok" ? "bg-brand" : "bg-sale"}`} style={{ width: `${Math.min(100, d.used_pct)}%` }} />
                  </div>
                  <p className="text-xs text-ink-muted">
                    {d.used_gb} / {d.total_gb} GB · {d.free_gb} GB free · {d.path}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className={card}>
              <CardHeader className="pb-2"><CardTitle className="text-base">Queues (Redis)</CardTitle></CardHeader>
              <CardContent className="space-y-1 text-sm">
                {redis?.error ? <p className="text-sale">Unreachable ({redis.error})</p> : (
                  <>
                    {Object.entries(redis?.queue_lengths ?? {}).map(([q, n]) => (
                      <p key={q} className="flex justify-between"><span className="text-ink-muted">{q}</span><span className={n > 100 ? "text-sale" : ""}>{formatNumber(n)} waiting</span></p>
                    ))}
                    <p className="flex justify-between pt-1"><span className="text-ink-muted">Memory</span><span>{redis?.used_memory}</span></p>
                  </>
                )}
              </CardContent>
            </Card>
            <SearchIndexCard className={card} diskPct={search?.error ? undefined : search?.disk_used_pct} />
            <Card className={card}>
              <CardHeader className="pb-2"><CardTitle className="text-base">Background jobs</CardTitle></CardHeader>
              <CardContent className="space-y-1 text-sm">
                <p className="flex justify-between gap-2"><span className="text-ink-muted">Last vendor sync</span><span className="text-right">{timeAgo(jobs?.last_successful_sync)}</span></p>
                {Object.entries(jobs?.last_runs ?? {}).map(([k, r]) => (
                  <div key={k} className="border-t border-border pt-1.5">
                    <p className="text-ink-muted">{humanize(k.replace(/[:_]/g, " "))}</p>
                    <p className="flex items-center gap-2 text-xs"><StatusBadge status={r.status} /> {timeAgo(r.finished_at)}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
          <Card className={card}>
            <CardHeader className="pb-2"><CardTitle className="text-base">Database · {mb(db?.size_bytes)}</CardTitle></CardHeader>
            <CardContent>
              <DataTable
                persistKey="health"
                compact
                columns={[
                  { key: "t", header: "Largest tables", cell: (r) => <code className="text-xs">{r.table}</code> },
                  { key: "r", header: "Rows", align: "right", cell: (r) => formatNumber(r.rows) },
                  { key: "b", header: "Size", align: "right", cell: (r) => mb(r.bytes) },
                ]}
                data={db?.largest_tables}
                getRowId={(r) => r.table}
                emptyMessage={db?.error ? `Unavailable (${db.error})` : "—"}
              />
            </CardContent>
          </Card>
        </>
      )}
      <Card className={card}>
        <CardHeader className="pb-2"><CardTitle className="text-base">Data retention</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {retention.data?.problems.map((p) => <p key={p} className="rounded-md bg-sale-soft p-2 text-sm text-sale">{p}</p>)}
          <DataTable
            persistKey="health-2"
            compact
            columns={[
              { key: "t", header: "Table", cell: (p) => <code className="text-xs">{p.table}</code> },
              { key: "p", header: "Policy", cell: (p) => p.policy },
              { key: "r", header: "Rows", align: "right", cell: (p) => formatNumber(p.rows) },
              { key: "o", header: "Oldest", cell: (p) => <span className="text-ink-muted">{timeAgo(p.oldest)}</span> },
              { key: "s", header: "Setting", cell: (p) => <code className="text-xs text-ink-muted">{p.setting}</code> },
            ]}
            data={retention.data?.policies}
            getRowId={(p) => p.table}
            isLoading={retention.isLoading}
          />
          <p className="text-xs text-ink-muted">Change with the RETENTION_*_DAYS settings on the server (0 = keep forever). Orders and reviews are never deleted.</p>
        </CardContent>
      </Card>
    </div>
  );
}
