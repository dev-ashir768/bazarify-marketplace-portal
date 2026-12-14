"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Brain, CircleAlert, CircleCheck, CircleDashed } from "lucide-react";

import { FloatingSelect } from "@/components/shared/floating-select";
import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { DataTable, type Column } from "@/components/data-table";
import { StatCard } from "@/components/shared/stat-card";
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
import { cn } from "@/lib/utils";
import { getMLStatus, setMLConfig, trainML, type MLModel, type MLStatus } from "@/services/ranking.service";

const CARD = "rounded-2xl border-0 shadow-sm ring-1 ring-border/60";

const RESULT_LABEL: Record<string, string> = {
  succeeded: "Usable",
  rejected: "Rejected",
  insufficient_data: "Not enough data",
  failed: "Failed",
  running: "Training…",
};

/** "need >= 50 products ... have 3 products, 1 conversions" -> numbers for a progress hint. */
function dataProgress(error: string | null) {
  const m = error?.match(/have (\d+) products?, (\d+) conversions?/);
  return m ? { products: Number(m[1]), conversions: Number(m[2]) } : null;
}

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
  const noModel = usable.length === 0;
  const dirty = modelId !== (s.config.model_id ?? usable[0]?.id ?? "") || alpha !== s.config.alpha || auto !== s.config.auto_update;
  return (
    <Card className={CARD}>
      <CardHeader>
        <CardTitle className="text-base">Blend</CardTitle>
        <CardDescription>
          Final score = (1 − α) × rules + α × learned. α stops at {s.max_alpha}, so your ranking rules always count for at least half.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5">
        <div className="grid gap-1.5">
          <FloatingSelect
            label="Model"
            name="ml-model"
            value={modelId}
            onChange={(v) => setModelId(v ?? "")}
            isDisabled={!canManage || noModel}
            placeholder={noModel ? "No usable model yet" : "Choose a model"}
            options={usable.map((m) => ({
              value: m.id,
              label: `${formatDateTime(m.started_at)} · +${formatPercent(m.metrics?.improvement, 2)} vs baseline`,
            }))}
          />
          {noModel && <p className="text-xs text-ink-muted">Train a model first. Only models that beat the baseline can be picked.</p>}
        </div>

        <div className="grid gap-2">
          <div className="flex items-baseline justify-between">
            <Label htmlFor="ml-alpha">Weight (α)</Label>
            <span className="font-price text-sm font-semibold tabular-nums">{alpha.toFixed(2)}</span>
          </div>
          <input
            id="ml-alpha"
            type="range"
            min={0}
            max={s.max_alpha}
            step={0.05}
            value={alpha}
            disabled={!canManage || (!modelId && alpha === 0)}
            onChange={(e) => setAlpha(Number(e.target.value))}
            className="w-full accent-[var(--brand)] disabled:opacity-50"
          />
          <div className="flex justify-between text-xs text-ink-muted">
            <span>0 · rules only</span>
            <span>{s.max_alpha} · half learned</span>
          </div>
        </div>

        <label htmlFor="ml-auto" className="flex items-start gap-3 rounded-xl bg-surface/60 p-3">
          <Switch id="ml-auto" checked={auto} onCheckedChange={setAuto} disabled={!canManage} className="mt-0.5" />
          <span className="grid gap-0.5">
            <span className="text-sm font-medium">Auto-update weekly</span>
            <span className="text-xs text-ink-muted">The weekly retrain replaces the model, but only if it passes validation.</span>
          </span>
        </label>

        {canManage && (
          <div className="flex justify-end">
            <Button onClick={() => save.mutate()} disabled={save.isPending || !dirty || (alpha > 0 && !modelId)}>
              {save.isPending ? "Saving…" : "Save"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Check({ ok, children }: { ok: boolean | null; children: React.ReactNode }) {
  const Icon = ok === null ? CircleDashed : ok ? CircleCheck : CircleAlert;
  return (
    <li className="flex gap-3">
      <Icon className={cn("mt-0.5 size-4 shrink-0", ok === null ? "text-ink-muted" : ok ? "text-success" : "text-rating")} />
      <span className="text-sm text-ink-muted">{children}</span>
    </li>
  );
}

function SafetyCard({ s }: { s: MLStatus }) {
  const last = s.models[0];
  const progress = dataProgress(last?.error ?? null);
  const enoughData = last ? last.status !== "insufficient_data" : null;
  const beatBaseline = last && last.status !== "insufficient_data" ? last.status === "succeeded" : null;
  return (
    <Card className={CARD}>
      <CardHeader>
        <CardTitle className="text-base">Safety checks</CardTitle>
        <CardDescription>A model is only used when every check passes. Status is from the latest training run.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-3">
          <Check ok={enoughData}>
            <span className="font-medium text-ink">Enough data:</span> at least 50 products with 20+ views and 30 conversions.
            {progress && (
              <span className="mt-1 block text-xs">
                Now {formatNumber(progress.products)} / 50 products · {formatNumber(progress.conversions)} / 30 conversions
              </span>
            )}
          </Check>
          <Check ok={beatBaseline}>
            <span className="font-medium text-ink">Beats the baseline</span> on 20% of products it never saw (log-loss); otherwise it is
            rejected.
          </Check>
          <Check ok={true}>
            <span className="font-medium text-ink">No popularity loop:</span> views and sales aren&apos;t inputs, so popular products
            aren&apos;t simply pushed further.
          </Check>
        </ul>
      </CardContent>
    </Card>
  );
}

const columns: Column<MLModel>[] = [
  { key: "when", header: "Trained", size: 200, cell: (m) => formatDateTime(m.finished_at ?? m.started_at) },
  {
    key: "status",
    header: "Result",
    size: 170,
    cell: (m) => <StatusBadge status={m.status} label={RESULT_LABEL[m.status] ?? humanize(m.status)} />,
  },
  { key: "rows", header: "Products", align: "right", size: 120, cell: (m) => formatNumber(m.rows) },
  {
    key: "imp",
    header: "vs baseline",
    align: "right",
    size: 140,
    cell: (m) => (m.metrics ? `+${formatPercent(m.metrics.improvement, 2)}` : "—"),
  },
  {
    key: "odds",
    header: "What raises conversion",
    size: 560,
    className: "whitespace-normal",
    cell: (m) => {
      if (m.odds_ratio_per_std)
        return (
          <span className="flex flex-wrap gap-1">
            {Object.entries(m.odds_ratio_per_std)
              .sort((a, b) => b[1] - a[1])
              .map(([f, v]) => (
                <StatusBadge key={f} tone={v > 1.1 ? "success" : v < 0.9 ? "danger" : "neutral"} label={`${humanize(f)} ×${v}`} />
              ))}
          </span>
        );
      const p = dataProgress(m.error);
      return (
        <span className="text-xs text-ink-muted">
          {p ? `Needs 50 products and 30 conversions; had ${formatNumber(p.products)} and ${formatNumber(p.conversions)}.` : (m.error ?? "—")}
        </span>
      );
    },
  },
];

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
  const active = data?.models.find((m) => m.id === data.config.model_id);
  const last = data?.models[0];
  return (
    <div className="space-y-6">
      <PageHeader
        title="Learned ranking"
        description="A model that learns which products convert (view → cart → purchase) from category-relative rating/reviews, price, stock, images and freshness."
        actions={
          canManage && (
            <Button onClick={() => train.mutate()} disabled={train.isPending}>
              <Brain className="size-4" /> {train.isPending ? "Training…" : "Train now"}
            </Button>
          )
        }
      />
      {error && <QueryError error={error} onRetry={() => refetch()} />}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          loading={isLoading}
          label="Learned signal"
          value={data && data.config.alpha > 0 ? `On · α ${data.config.alpha}` : "Off"}
          hint={data && data.config.alpha > 0 ? "Blended with your ranking rules" : "Ranking uses your rules only"}
        />
        <StatCard
          loading={isLoading}
          label="Active model"
          value={active ? `+${formatPercent(active.metrics?.improvement, 2)}` : "None"}
          hint={active ? `Trained ${formatDateTime(active.started_at)}` : "No model in use"}
        />
        <StatCard
          loading={isLoading}
          label="Last training"
          value={last ? (RESULT_LABEL[last.status] ?? humanize(last.status)) : "Never"}
          hint={last ? formatDateTime(last.finished_at ?? last.started_at) : "Press Train now to start"}
          alert={!!last && last.status !== "succeeded"}
        />
      </div>
      {isLoading && <Skeleton className="h-72 w-full rounded-2xl" />}
      {data && (
        <>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <ConfigCard key={`${data.config.model_id}-${data.config.alpha}-${data.models[0]?.id}`} s={data} />
            <SafetyCard s={data} />
          </div>
          <section className="space-y-3">
            <div>
              <h2 className="text-base font-semibold">Training runs</h2>
              <p className="text-sm text-ink-muted">Every run, newest first. Only “Usable” models can be picked in Blend.</p>
            </div>
            <DataTable
              persistKey="ml-training-runs"
              columns={columns}
              data={data.models}
              getRowId={(m) => m.id}
              emptyMessage="No training runs yet. Press Train now."
            />
          </section>
        </>
      )}
    </div>
  );
}
