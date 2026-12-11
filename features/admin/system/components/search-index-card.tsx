"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DatabaseZap } from "lucide-react";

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
import { toast } from "@/components/ui/toast";
import { useCan } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { formatNumber } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { getSearchStatus, rebuildSearchIndex } from "@/services/system.service";

const clusterTone = (s?: string | null): Tone => (s === "red" ? "danger" : s === "yellow" ? "warning" : "success");

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <p className="flex items-center justify-between gap-2">
      <span className="text-ink-muted">{label}</span>
      <span className="text-right">{children}</span>
    </p>
  );
}

/** OpenSearch status plus the "Rebuild index" action (after a deploy that changes the index layout). */
export function SearchIndexCard({ className, diskPct }: { className?: string; diskPct?: number }) {
  const qc = useQueryClient();
  const canManage = useCan("catalog:manage");
  const [confirming, setConfirming] = useState(false);
  const { data: s, error } = useQuery({
    queryKey: queryKeys.system.search(),
    queryFn: getSearchStatus,
    // Poll while a rebuild runs so the card shows when it's done.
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

  const rebuild = useMutation({
    mutationFn: rebuildSearchIndex,
    onSuccess: () => {
      setConfirming(false);
      wasRebuilding.current = true;
      qc.invalidateQueries({ queryKey: queryKeys.system.search() });
      toast.add({ title: "Rebuilding search index", description: "Search keeps working; this card updates when it's done.", type: "info" });
    },
    onError: (e) => {
      setConfirming(false);
      toast.add({ title: "Couldn't start the rebuild", description: toApiError(e).display, type: "error" });
    },
  });

  const unavailable = error || (s && !s.available);
  const needsRebuild = !!s?.available && (s.outdated || !s.in_sync);

  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Search (OpenSearch)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {unavailable ? (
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
          </div>
        )}

        {needsRebuild && !s?.rebuilding && (
          <p className="rounded-lg bg-rating/10 px-3 py-2 text-xs text-ink">
            {s?.outdated
              ? `This version of the app expects index layout v${s.mapping_version}; the live index is v${s.index_mapping_version ?? "?"}. Rebuild it after a deploy.`
              : "Some products are missing from search or shouldn't be there. A rebuild fixes it."}
          </p>
        )}

        {canManage && !unavailable && (
          <Button
            variant={needsRebuild ? "default" : "outline"}
            size="sm"
            className="w-full"
            disabled={!s || s.rebuilding || rebuild.isPending}
            onClick={() => setConfirming(true)}
          >
            <DatabaseZap className="size-4" />
            {s?.rebuilding ? "Rebuilding…" : "Rebuild search index"}
          </Button>
        )}
      </CardContent>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Rebuild the search index?</AlertDialogTitle>
            <AlertDialogDescription>
              Every product is indexed again into a new index, then search switches over to it at once. Search keeps working the whole
              time, and no product or order changes. It usually takes a minute or two.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={rebuild.isPending} onClick={() => rebuild.mutate()}>
              {rebuild.isPending ? "Starting…" : "Rebuild"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
