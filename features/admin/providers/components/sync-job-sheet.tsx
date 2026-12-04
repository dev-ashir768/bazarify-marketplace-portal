"use client";

import { useQuery } from "@tanstack/react-query";

import { QueryError } from "@/components/shared/query-error";
import { StatusBadge } from "@/components/shared/status-badge";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime, formatNumber } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { getSyncJob, listSyncLogs } from "@/services/providers.service";

const ACTIVE = new Set(["pending", "running"]);

/** One sync job: counters + its log lines. Polls while the job is still running. */
export function SyncJobSheet({ jobId, onOpenChange }: { jobId: string | null; onOpenChange: (open: boolean) => void }) {
  const job = useQuery({
    queryKey: queryKeys.providers.job(jobId ?? ""),
    queryFn: () => getSyncJob(jobId!),
    enabled: !!jobId,
    refetchInterval: (q) => (q.state.data && ACTIVE.has(q.state.data.status) ? 2000 : false),
  });
  const logs = useQuery({
    queryKey: [...queryKeys.providers.logs(jobId ?? "", 0), job.data?.status],
    queryFn: () => listSyncLogs({ job_id: jobId!, limit: 200, offset: 0 }),
    enabled: !!jobId,
  });
  const j = job.data;
  return (
    <Sheet open={!!jobId} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            Sync job {j && <StatusBadge status={j.status} />}
          </SheetTitle>
          <SheetDescription>
            {j ? `${j.sync_type} · ${j.trigger} · started ${formatDateTime(j.started_at ?? j.created_at)}` : "Loading…"}
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-4 px-4 pb-6">
          {job.error && <QueryError error={job.error} onRetry={() => job.refetch()} />}
          {j && (
            <div className="grid grid-cols-5 gap-2 text-center">
              {(
                [
                  ["Seen", j.items_seen],
                  ["New", j.items_created],
                  ["Changed", j.items_updated],
                  ["Same", j.items_unchanged],
                  ["Removed", j.items_removed],
                ] as const
              ).map(([label, n]) => (
                <div key={label} className="rounded-lg bg-surface p-2">
                  <p className="font-price text-lg font-semibold">{formatNumber(n)}</p>
                  <p className="text-[11px] text-ink-muted">{label}</p>
                </div>
              ))}
            </div>
          )}
          {j?.error_message && <p className="rounded-md bg-sale-soft p-2 text-xs text-sale">{j.error_message}</p>}
          <div className="space-y-1">
            <p className="text-xs font-semibold tracking-wide text-ink-muted uppercase">Log</p>
            {logs.isLoading && <Skeleton className="h-24 w-full" />}
            {logs.data?.items.map((l) => (
              <div key={l.id} className="flex gap-2 border-b border-border py-1.5 text-xs">
                <span className={l.level === "error" ? "font-semibold text-sale" : "text-ink-muted"}>{l.level}</span>
                <span className="flex-1">{l.message}</span>
                <span className="shrink-0 text-ink-muted">{formatDateTime(l.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
