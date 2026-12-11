"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { Segmented } from "@/components/shared/segmented";
import { DataTable } from "@/components/data-table";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useCan } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { formatNumber, formatPercent, humanize, timeAgo } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { getRecAnalytics } from "@/services/analytics.service";
import { getRecommendationStatus, recomputeRecommendations } from "@/services/ranking.service";

export function RecommendationsView() {
  const canManage = useCan("catalog:manage");
  const canAnalytics = useCan("analytics:read");
  const [days, setDays] = useState(30);
  const status = useQuery({ queryKey: queryKeys.ranking.recs(), queryFn: getRecommendationStatus });
  const perf = useQuery({ queryKey: queryKeys.analytics.recs(days), queryFn: () => getRecAnalytics(days), enabled: canAnalytics });
  const recompute = useMutation({
    mutationFn: recomputeRecommendations,
    onSuccess: () => toast.add({ title: "Recompute queued", description: "Engagement stats, then related products.", type: "success" }),
    onError: (e) => toast.add({ title: "Couldn't start", description: toApiError(e).display, type: "error" }),
  });
  const s = status.data;
  const related = s?.runs["recommendations:related"];
  const ranking = s?.runs["ranking"];
  return (
    <div className="space-y-6">
      <PageHeader
        className="mb-0"
        title="Recommendations"
        description="“Customers also viewed”, trending and personal picks, built from how shoppers browse."
        actions={
          canManage && (
            <Button onClick={() => recompute.mutate()} disabled={recompute.isPending}>
              <RefreshCw className="size-4" /> Recompute now
            </Button>
          )
        }
      />
      {status.error && <QueryError error={status.error} onRetry={() => status.refetch()} />}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard loading={!s} label="Related product pairs" value={formatNumber(s?.related_pairs)} hint="“also viewed” links" />
        <StatCard loading={!s} label="Products with engagement" value={formatNumber(s?.products_with_engagement)} hint={`stats updated ${timeAgo(s?.stats_updated_at)}`} />
        <StatCard
          loading={!s}
          label="Related products run"
          value={related ? <StatusBadge status={related.status} /> : "never"}
          hint={related ? `${timeAgo(related.finished_at ?? related.started_at)} · ${formatNumber(related.rows)} rows` : "runs every 6 h"}
        />
        <StatCard
          loading={!s}
          label="Ranking run"
          value={ranking ? <StatusBadge status={ranking.status} /> : "never"}
          hint={ranking ? `${timeAgo(ranking.finished_at ?? ranking.started_at)} · ${formatNumber(ranking.rows)} products` : "runs hourly"}
        />
      </div>
      {canAnalytics && (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold">Do recommendations get clicked?</h2>
            <Segmented label="Period" value={days} onChange={setDays} options={[{ value: 7, label: "7 days" }, { value: 30, label: "30 days" }, { value: 90, label: "90 days" }]} />
          </div>
          {perf.error && <QueryError error={perf.error} onRetry={() => perf.refetch()} />}
          <DataTable
            persistKey="recommendations"
            compact
            columns={[
              { key: "kind", header: "Type", cell: (r) => humanize(r.kind) },
              { key: "clicks", header: "Clicks", align: "right", cell: (r) => formatNumber(r.clicks) },
              { key: "carts", header: "Added to cart after", align: "right", cell: (r) => formatNumber(r.carts_after_click) },
              { key: "rate", header: "Cart rate", align: "right", cell: (r) => formatPercent(r.clicks ? r.carts_after_click / r.clicks : null, 1) },
            ]}
            data={perf.data}
            getRowId={(r) => r.kind}
            emptyMessage="No recommendation clicks in this period. The website sends them with source “recommendation”."
            isLoading={perf.isLoading}
          />
        </div>
      )}
    </div>
  );
}
