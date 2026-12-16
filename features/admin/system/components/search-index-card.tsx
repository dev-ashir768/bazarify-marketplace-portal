"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DatabaseZap, HardDrive, Unlock } from "lucide-react";

import { StatusBadge, type Tone } from "@/components/shared/status-badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { useCan } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { formatNumber } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import {
  clearSearchReadOnly,
  getSearchStatus,
  pruneSearchIndices,
  rebuildSearchIndex,
} from "@/services/system.service";

const clusterTone = (s?: string | null): Tone => (s === "red" ? "danger" : s === "yellow" ? "warning" : "success");

type ConfirmAction = "rebuild" | "clear-lock" | "prune" | null;

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <p className="flex items-center justify-between gap-2">
      <span className="text-ink-muted">{label}</span>
      <span className="text-right">{children}</span>
    </p>
  );
}

/** OpenSearch status plus rebuild / write-lock / prune actions. */
export function SearchIndexCard({ className, diskPct }: { className?: string; diskPct?: number }) {
  const qc = useQueryClient();
  const canManage = useCan("catalog:manage");
  const [confirming, setConfirming] = useState<ConfirmAction>(null);
  const { data: s, error } = useQuery({
    queryKey: queryKeys.system.search(),
    queryFn: getSearchStatus,
    refetchInterval: (q) => (q.state.data?.rebuilding ? 3_000 : 60_000),
  });

  const wasRebuilding = useRef(false);
  useEffect(() => {
    if (!s) return;
    if (wasRebuilding.current && !s.rebuilding) {
      toast.add({
        title: "Search index rebuilt",
        description: `${formatNumber(s.documents)} products are searchable.`,
        type: "success",
      });
    }
    wasRebuilding.current = s.rebuilding;
  }, [s]);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: queryKeys.system.search() });
    qc.invalidateQueries({ queryKey: queryKeys.system.health() });
  };

  const rebuild = useMutation({
    mutationFn: rebuildSearchIndex,
    onSuccess: () => {
      setConfirming(null);
      wasRebuilding.current = true;
      invalidate();
      toast.add({ title: "Rebuilding search index", description: "Search keeps working; this card updates when it's done.", type: "info" });
    },
    onError: (e) => {
      setConfirming(null);
      toast.add({ title: "Couldn't start the rebuild", description: toApiError(e).display, type: "error" });
    },
  });

  const clearLock = useMutation({
    mutationFn: clearSearchReadOnly,
    onSuccess: (r) => {
      setConfirming(null);
      invalidate();
      toast.add({
        title: r.still_blocked ? "Write lock still set" : "Write lock cleared",
        description: r.still_blocked
          ? "OpenSearch may still be over the disk watermark — free disk, then try again."
          : `Unlocked ${formatNumber(r.cleared_indices.length)} index(es). You can rebuild now.`,
        type: r.still_blocked ? "warning" : "success",
      });
    },
    onError: (e) => {
      setConfirming(null);
      toast.add({ title: "Couldn't clear the write lock", description: toApiError(e).display, type: "error" });
    },
  });

  const prune = useMutation({
    mutationFn: pruneSearchIndices,
    onSuccess: (r) => {
      setConfirming(null);
      invalidate();
      toast.add({
        title: r.deleted.length ? "Unused indices deleted" : "Nothing to delete",
        description: r.deleted.length
          ? `Removed ${formatNumber(r.deleted.length)} old index(es). Live index kept.`
          : "Only the live search index is present.",
        type: "success",
      });
    },
    onError: (e) => {
      setConfirming(null);
      toast.add({ title: "Couldn't delete unused indices", description: toApiError(e).display, type: "error" });
    },
  });

  const unavailable = error || (s && !s.available);
  const needsRebuild = !!s?.available && (s.outdated || !s.in_sync);
  const busy = !s || s.rebuilding || rebuild.isPending || clearLock.isPending || prune.isPending;
  const unused = s?.unused_index_count ?? 0;
  const blocked = !!s?.read_only_blocked;

  const dialog =
    confirming === "rebuild"
      ? {
          title: "Rebuild the search index?",
          description:
            "Every product is indexed again into a new index, then search switches over to it at once. Search keeps working the whole time, and no product or order changes. It usually takes a minute or two.",
          action: "Rebuild",
          pending: rebuild.isPending,
          run: () => rebuild.mutate(),
        }
      : confirming === "clear-lock"
        ? {
            title: "Clear the OpenSearch write lock?",
            description:
              "Disk pressure can make OpenSearch refuse writes. This removes that lock so indexing can run again. Free disk space if usage is still very high, or the lock may come back.",
            action: "Clear write lock",
            pending: clearLock.isPending,
            run: () => clearLock.mutate(),
          }
        : confirming === "prune"
          ? {
              title: "Delete unused search indices?",
              description: `Removes ${formatNumber(unused)} old product index(es) that search is not using. The live index stays. This frees OpenSearch disk; it does not change products or orders.`,
              action: "Delete unused",
              pending: prune.isPending,
              run: () => prune.mutate(),
            }
          : null;

  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Search (OpenSearch)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {!s && !error ? (
          <div className="space-y-2.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-5 w-20" />
              </div>
            ))}
          </div>
        ) : unavailable ? (
          <p className="text-sale">Unreachable{s?.error ? ` (${s.error})` : ""}: search falls back to the database</p>
        ) : (
          <div className="space-y-1">
            <Row label="Cluster">
              <StatusBadge tone={clusterTone(s?.cluster_status)} label={s?.cluster_status ?? "—"} />
            </Row>
            {diskPct != null && <Row label="Disk">{diskPct}%</Row>}
            <Row label="Products indexed">
              {s ? `${formatNumber(s.documents)} / ${formatNumber(s.db_searchable_products)}` : "—"}
            </Row>
            <Row label="Index">
              {s?.rebuilding ? (
                <StatusBadge tone="info" label="Rebuilding…" />
              ) : s?.outdated ? (
                <StatusBadge tone="warning" label="Outdated layout" />
              ) : s && !s.in_sync ? (
                <StatusBadge tone="warning" label="Out of sync" />
              ) : (
                <StatusBadge tone="success" label="Up to date" />
              )}
            </Row>
            <Row label="Write lock">
              {blocked ? <StatusBadge tone="danger" label="Locked" /> : <StatusBadge tone="success" label="Open" />}
            </Row>
            <Row label="Unused indices">{formatNumber(unused)}</Row>
          </div>
        )}

        {blocked && !s?.rebuilding && (
          <p className="rounded-lg bg-sale/10 px-3 py-2 text-xs text-ink">
            OpenSearch is refusing writes (usually disk too full). Clear the write lock, free disk if needed, then rebuild.
          </p>
        )}
        {needsRebuild && !blocked && !s?.rebuilding && (
          <p className="rounded-lg bg-rating/10 px-3 py-2 text-xs text-ink">
            {s?.outdated
              ? `This version of the app expects index layout v${s.mapping_version}; the live index is v${s.index_mapping_version ?? "?"}. Rebuild it after a deploy.`
              : "Some products are missing from search or shouldn't be there. A rebuild fixes it."}
          </p>
        )}

        {canManage && !unavailable && s && (
          <div className="flex flex-col gap-2">
            <Button
              variant={blocked ? "default" : "outline"}
              size="sm"
              className="w-full"
              disabled={busy || !blocked}
              onClick={() => setConfirming("clear-lock")}
            >
              <Unlock className="size-4" />
              Clear write lock
            </Button>
            <Button
              variant={unused > 0 ? "default" : "outline"}
              size="sm"
              className="w-full"
              disabled={busy || unused < 1}
              onClick={() => setConfirming("prune")}
            >
              <HardDrive className="size-4" />
              Delete unused indices{unused > 0 ? ` (${formatNumber(unused)})` : ""}
            </Button>
            <Button
              variant={needsRebuild && !blocked ? "default" : "outline"}
              size="sm"
              className="w-full"
              disabled={busy}
              onClick={() => setConfirming("rebuild")}
            >
              <DatabaseZap className="size-4" />
              {s?.rebuilding ? "Rebuilding…" : "Rebuild search index"}
            </Button>
          </div>
        )}
      </CardContent>

      <AlertDialog open={!!dialog} onOpenChange={(open) => !open && setConfirming(null)}>
        {dialog && (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{dialog.title}</AlertDialogTitle>
              <AlertDialogDescription>{dialog.description}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction disabled={dialog.pending} onClick={() => dialog.run()}>
                {dialog.pending ? "Working…" : dialog.action}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </Card>
  );
}
