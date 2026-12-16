"use client";

import { PeriodPicker } from "@/components/shared/date-range-picker";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";

import { OutlinedInput } from "@/components/shared/outlined-field";
import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { DataTable } from "@/components/data-table";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { useCan } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { formatNumber, formatPercent, humanize, timeAgo } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { getRecAnalytics } from "@/services/analytics.service";
import {
  getRecommendationStatus,
  previewForYou,
  recomputeRecommendations,
  updateForYouSettings,
  type ForYouPreview,
  type ForYouSettings,
} from "@/services/ranking.service";

const CARD = "rounded-2xl border-0 shadow-sm ring-1 ring-border/60";

function ForYouCard({ forYou }: { forYou: ForYouSettings }) {
  const qc = useQueryClient();
  const canManage = useCan("catalog:manage");
  const [enabled, setEnabled] = useState(forYou.enabled);
  const [limit, setLimit] = useState(forYou.default_limit);
  const [seen, setSeen] = useState(`${forYou.enabled}:${forYou.default_limit}`);
  if (seen !== `${forYou.enabled}:${forYou.default_limit}`) {
    // Saved settings changed on the server: show them (adjusting state while rendering, not in an effect).
    setSeen(`${forYou.enabled}:${forYou.default_limit}`);
    setEnabled(forYou.enabled);
    setLimit(forYou.default_limit);
  }
  const dirty = enabled !== forYou.enabled || limit !== forYou.default_limit;
  const save = useMutation({
    mutationFn: () => updateForYouSettings({ enabled, default_limit: limit }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.ranking.recs() });
      toast.add({
        title: enabled ? "For You on" : "For You off",
        description: enabled ? "Shoppers see personalized picks on home." : "The home row will hide until turned back on.",
        type: "success",
      });
    },
    onError: (e) => toast.add({ title: "Couldn't save", description: toApiError(e).display, type: "error" }),
  });
  return (
    <Card className={CARD}>
      <CardHeader>
        <CardTitle className="text-base">For You</CardTitle>
        <CardDescription>
          Home “Recommended for You” shelf. Off returns an empty list so the website hides the row.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5">
        <label htmlFor="for-you-enabled" className="flex items-start gap-3 rounded-xl bg-surface/60 p-3">
          <Switch id="for-you-enabled" checked={enabled} onCheckedChange={setEnabled} disabled={!canManage} className="mt-0.5" />
          <span className="grid gap-0.5">
            <span className="text-sm font-medium">Enabled</span>
            <span className="text-xs text-ink-muted">When off, public API returns kind “disabled”.</span>
          </span>
        </label>
        <OutlinedInput
          label="Default preview limit"
          name="for-you-limit"
          type="number"
          min={1}
          max={48}
          value={limit}
          disabled={!canManage}
          onChange={(e) => setLimit(Math.min(48, Math.max(1, Number(e.target.value) || 1)))}
          className="max-w-48"
        />
        {canManage && (
          <div className="flex justify-end">
            <Button onClick={() => save.mutate()} disabled={save.isPending || !dirty}>
              {save.isPending ? "Saving…" : "Save"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function signalChips(signals: ForYouPreview["signals"][string] | undefined) {
  if (!signals) return null;
  const chips: string[] = [];
  if (signals.fallback) chips.push(`fallback: ${signals.fallback}`);
  if (signals.related_to?.length) chips.push(`related to ${signals.related_to.length}`);
  if (signals.category_affinity) chips.push(`category ${signals.category_affinity.slice(0, 8)}…`);
  if (signals.rank_score != null) chips.push(`rank ${signals.rank_score.toFixed(2)}`);
  if (!chips.length) return null;
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {chips.map((c) => (
        <span key={c} className="rounded-md bg-surface px-1.5 py-0.5 text-[11px] text-ink-muted ring-1 ring-border/50">
          {c}
        </span>
      ))}
    </div>
  );
}

function ForYouPreviewPanel() {
  const canRead = useCan("catalog:read");
  const [owner, setOwner] = useState("");
  const preview = useMutation({
    mutationFn: () => previewForYou({ owner: owner.trim() || null, limit: 8 }),
    onError: (e) => toast.add({ title: "Preview failed", description: toApiError(e).display, type: "error" }),
  });
  if (!canRead) return null;
  const data = preview.data;
  return (
    <Card className={CARD}>
      <CardHeader>
        <CardTitle className="text-base">Preview For You</CardTitle>
        <CardDescription>Run the shelf for a session owner (anonymous X-Session-Id style key) and see why each pick was chosen.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <OutlinedInput
            label="Session owner"
            name="for-you-owner"
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
            placeholder="leave empty for cold start"
            autoComplete="off"
            className="min-w-[16rem] flex-1"
          />
          <Button onClick={() => preview.mutate()} disabled={preview.isPending} className="mb-0.5 h-12.5">
            {preview.isPending ? "Running…" : "Run preview"}
          </Button>
        </div>
        {data && (
          <div className="grid gap-3">
            <div className="flex items-center gap-2 text-sm font-sans">
              <span className="text-ink-muted">Kind</span>
              <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-medium text-ink ring-1 ring-inset ring-border">
                {humanize(data.kind)}
              </span>
              <span className="text-ink-muted">{formatNumber(data.items.length)} items</span>
            </div>
            {data.items.length === 0 ? (
              <p className="text-sm text-ink-muted">No products returned.</p>
            ) : (
              <ul className="divide-y divide-border/60 rounded-xl ring-1 ring-border/50">
                {data.items.map((item) => (
                  <li key={item.id} className="px-3 py-2">
                    <div className="text-sm font-medium">{item.title}</div>
                    <div className="text-xs text-ink-muted">{item.id}</div>
                    {signalChips(data.signals[item.id])}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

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
      {s?.for_you && (
        <div className="grid gap-4 lg:grid-cols-2">
          <ForYouCard forYou={s.for_you} />
          <ForYouPreviewPanel />
        </div>
      )}
      {canAnalytics && (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold">Do recommendations get clicked?</h2>
            <PeriodPicker days={days} onChange={setDays} />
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
