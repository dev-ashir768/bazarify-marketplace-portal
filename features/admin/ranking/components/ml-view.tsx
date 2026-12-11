"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Brain } from "lucide-react";

import { FloatingSelect } from "@/components/shared/floating-select";
import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { DataTable, type Column } from "@/components/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { useCan } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { formatDateTime, formatNumber, formatPercent, humanize } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { getMLStatus, setMLConfig, trainML, type MLModel, type MLStatus } from "@/services/ranking.service";

function ConfigCard({ s }: { s: MLStatus }) {
  const qc = useQueryClient();
  const canManage = useCan("catalog:manage");
  const usable = s.models.filter((m) => m.status === "succeeded");
  const [modelId, setModelId] = useState(s.config.model_id ?? usable[0]?.id ?? "");
  const [alpha, setAlpha] = useState(s.config.alpha);
  const [auto, setAuto] = useState(s.config.auto_update);
  const save = useMutation({
    mutationFn: () => setMLConfig({ model_id: modelId || null, alpha, auto_update: auto }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.ranking.ml() });
      toast.add({ title: alpha > 0 ? "Learned signal on" : "Learned signal off", description: "Rankings are being recomputed.", type: "success" });
    },
    onError: (e) => toast.add({ title: "Couldn't save", description: toApiError(e).display, type: "error" }),
  });
  return (
    <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
      <CardHeader>
        <CardTitle className="text-base">Blend</CardTitle>
        <CardDescription>
          score = (1 − α) × rules + α × learned. α is capped at {s.max_alpha} so your rules always count for at least half. 0 = off.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="grid gap-1.5">
          <FloatingSelect
            label="Model"
            name="ml-model"
            value={modelId}
            onChange={(v) => setModelId(v ?? "")}
            isDisabled={!canManage}
            placeholder="No model"
            options={usable.map((m) => ({
              value: m.id,
              label: `${formatDateTime(m.started_at)} · +${formatPercent(m.metrics?.improvement, 2)} vs baseline`,
            }))}
          />
          {usable.length === 0 && <p className="text-xs text-ink-muted">Train a model first; only models that beat the baseline can be used.</p>}
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="ml-alpha">Weight α: {alpha.toFixed(2)}</Label>
          <input
            id="ml-alpha"
            type="range"
            min={0}
            max={s.max_alpha}
            step={0.05}
            value={alpha}
            disabled={!canManage || (!modelId && alpha === 0)}
            onChange={(e) => setAlpha(Number(e.target.value))}
            className="accent-[var(--brand)]"
          />
        </div>
        <div className="flex items-center gap-2">
          <Switch id="ml-auto" checked={auto} onCheckedChange={setAuto} disabled={!canManage} />
          <Label htmlFor="ml-auto">Weekly retrain replaces the model automatically (if it passes validation)</Label>
        </div>
        {canManage && (
          <div>
            <Button onClick={() => save.mutate()} disabled={save.isPending || (alpha > 0 && !modelId)}>
              Save
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function MLView() {
  const qc = useQueryClient();
  const canManage = useCan("catalog:manage");
  const { data, isLoading, error, refetch } = useQuery({ queryKey: queryKeys.ranking.ml(), queryFn: getMLStatus });
  const train = useMutation({
    mutationFn: trainML,
    onSuccess: (m) => {
      qc.invalidateQueries({ queryKey: queryKeys.ranking.ml() });
      toast.add({
        title: m.status === "succeeded" ? "Model trained" : m.status === "rejected" ? "Model rejected" : "Not enough data yet",
        description: m.error ?? `+${formatPercent(m.metrics?.improvement, 2)} better than the baseline on held-out products`,
        type: m.status === "succeeded" ? "success" : "info",
      });
    },
    onError: (e) => toast.add({ title: "Training failed", description: toApiError(e).display, type: "error" }),
  });
  const columns: Column<MLModel>[] = [
    { key: "when", header: "Trained", cell: (m) => formatDateTime(m.started_at) },
    { key: "status", header: "Result", cell: (m) => <StatusBadge status={m.status} /> },
    { key: "rows", header: "Products", align: "right", cell: (m) => formatNumber(m.rows) },
    { key: "imp", header: "Better than baseline", align: "right", cell: (m) => (m.metrics ? formatPercent(m.metrics.improvement, 2) : "—") },
    {
      key: "odds",
      header: "What raises conversion (odds per +1 std)",
      cell: (m) =>
        m.odds_ratio_per_std ? (
          <span className="flex flex-wrap gap-1">
            {Object.entries(m.odds_ratio_per_std)
              .sort((a, b) => b[1] - a[1])
              .map(([f, v]) => (
                <StatusBadge key={f} tone={v > 1.1 ? "success" : v < 0.9 ? "danger" : "neutral"} label={`${humanize(f)} ×${v}`} />
              ))}
          </span>
        ) : (
          <span className="text-xs text-ink-muted">{m.error}</span>
        ),
    },
  ];
  return (
    <div className="space-y-6">
      <PageHeader
        className="mb-0"
        title="Learned ranking"
        description="A model that learns which products convert (view → cart/purchase) from rating, reviews, price, stock, images and freshness."
        actions={
          canManage && (
            <Button onClick={() => train.mutate()} disabled={train.isPending}>
              <Brain className="size-4" /> {train.isPending ? "Training…" : "Train now"}
            </Button>
          )
        }
      />
      {error && <QueryError error={error} onRetry={() => refetch()} />}
      {isLoading && <Skeleton className="h-48 w-full" />}
      {data && (
        <>
          <div className="grid gap-4 lg:grid-cols-[420px_1fr]">
            <ConfigCard key={`${data.config.model_id}-${data.config.alpha}-${data.models[0]?.id}`} s={data} />
            <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
              <CardHeader>
                <CardTitle className="text-base">Safety checks</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-ink-muted">
                <p>Needs at least 50 products with 20+ views and 30 conversions; otherwise the run is “insufficient data”.</p>
                <p>A model must beat the constant baseline on 20% of products it never saw (log-loss), or it is “rejected” and can&apos;t be used.</p>
                <p>Engagement itself (views, sales) is not an input, so popular products aren&apos;t simply boosted further.</p>
                <p>
                  Now: {data.config.alpha > 0 ? <StatusBadge tone="success" label={`on, α = ${data.config.alpha}`} /> : <StatusBadge label="off (rules only)" />}
                </p>
              </CardContent>
            </Card>
          </div>
          <div>
            <h2 className="mb-3 text-base font-semibold">Training runs</h2>
            <DataTable
              persistKey="ml-models"
              columns={columns}
              data={data.models}
              getRowId={(m) => m.id}
              emptyMessage="No training runs yet."
            />
          </div>
        </>
      )}
    </div>
  );
}
