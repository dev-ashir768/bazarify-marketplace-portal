"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Pencil, Plus, RefreshCw } from "lucide-react";

import { SearchFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { StatusBadge } from "@/components/shared/status-badge";
import { Thumb } from "@/components/shared/thumb";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { useCan } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { formatDateTime, humanize } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { listCategories, listProducts } from "@/services/catalog.service";
import { explainRanking, FACTORS, listRules, recomputeRankings, type RankingRule } from "@/services/ranking.service";

import { RuleDialog } from "./rule-dialog";
import { IconButton } from "@/components/shared/icon-button";

/** Built-in default weights (backend ranking/factors.py), used when no default rule exists yet. */
const BUILT_IN: Record<string, number> = {
  rating: 3,
  review_confidence: 1,
  popularity: 2,
  sales: 2,
  price_competitiveness: 1.5,
  availability: 2,
  image_quality: 1,
  engagement: 1.5,
  freshness: 0.5,
};

function WeightBars({ weights }: { weights: Record<string, number> }) {
  const total = Object.values(weights).reduce((a, b) => a + b, 0) || 1;
  return (
    <div className="grid gap-1.5">
      {FACTORS.map((f) => (
        <div key={f} className="grid grid-cols-[140px_1fr_40px] items-center gap-2 text-xs">
          <span className="truncate text-ink-muted">{humanize(f)}</span>
          <span className="h-2 rounded-full bg-surface">
            <span className="block h-2 rounded-full bg-brand" style={{ width: `${((weights[f] ?? 0) / total) * 100}%` }} />
          </span>
          <span className="text-right tabular-nums">{Math.round(((weights[f] ?? 0) / total) * 100)}%</span>
        </div>
      ))}
    </div>
  );
}

function Explain() {
  const [q, setQ] = useState<string | undefined>();
  const [pid, setPid] = useState<string | null>(null);
  const products = useQuery({
    queryKey: ["catalog", "products", { q, limit: 8, offset: 0, picker: true }],
    queryFn: () => listProducts({ q, limit: 8, offset: 0 }),
    enabled: !!q,
  });
  const ex = useQuery({ queryKey: queryKeys.ranking.explain(pid ?? ""), queryFn: () => explainRanking(pid!), enabled: !!pid });
  const e = ex.data;
  return (
    <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
      <CardHeader>
        <CardTitle className="text-base">Why does a product rank where it does?</CardTitle>
        <CardDescription>Pick a product to see its factor values, the rule used and each factor&apos;s share of the score.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <SearchFilter value={q} onChange={setQ} placeholder="Search a product" className="sm:w-96" />
        {q && (
          <div className="flex flex-wrap gap-2">
            {products.data?.items.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPid(p.id)}
                className={`flex max-w-xs items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs ring-1 ${pid === p.id ? "bg-sidebar-accent ring-brand" : "ring-border hover:bg-surface"}`}
              >
                <Thumb src={p.image_url} className="size-8" />
                <span className="line-clamp-2">{p.title}</span>
              </button>
            ))}
            {products.data?.items.length === 0 && <p className="text-sm text-ink-muted">No products found.</p>}
          </div>
        )}
        {ex.error && <QueryError error={ex.error} />}
        {ex.isLoading && pid && <Skeleton className="h-40 w-full" />}
        {e && (
          <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
            <div className="rounded-xl bg-surface p-4">
              <p className="text-xs text-ink-muted">Score</p>
              <p className="font-price text-4xl font-semibold">{e.score.toFixed(3)}</p>
              <p className="mt-2 text-xs text-ink-muted">Rule: {e.rule?.name ?? "built-in default"}</p>
              <p className="text-xs text-ink-muted">Computed {formatDateTime(e.computed_at)}</p>
            </div>
            <div className="space-y-1.5">
              {Object.keys(e.contributions)
                .sort((a, b) => (e.contributions[b] as number) - (e.contributions[a] as number))
                .map((f) => {
                  const c = e.contributions[f] as number;
                  return (
                    <div key={f} className="grid grid-cols-[150px_1fr_130px] items-center gap-2 text-xs">
                      <span className="truncate">{humanize(f)}</span>
                      <span className="h-2 rounded-full bg-surface">
                        <span className="block h-2 rounded-full bg-brand" style={{ width: `${e.score ? (c / e.score) * 100 : 0}%` }} />
                      </span>
                      <span className="text-right text-ink-muted tabular-nums">
                        value {Number(e.factors[f] ?? 0).toFixed(2)} · +{c.toFixed(3)}
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function RulesView() {
  const canManage = useCan("catalog:manage");
  const [editing, setEditing] = useState<RankingRule | null | "new">(null);
  const rules = useQuery({ queryKey: queryKeys.ranking.rules(), queryFn: listRules });
  const categories = useQuery({ queryKey: queryKeys.catalog.categories(), queryFn: listCategories });
  const catName = new Map((categories.data ?? []).map((c) => [c.id, c.path.split("/").join(" › ")]));
  const recompute = useMutation({
    mutationFn: recomputeRankings,
    onSuccess: () => toast.add({ title: "Recompute queued", description: "All product scores are recalculated in the background.", type: "success" }),
    onError: (e) => toast.add({ title: "Couldn't start", description: toApiError(e).display, type: "error" }),
  });
  const defaultRule = rules.data?.find((r) => r.scope_key === "default" && r.is_active);
  const defaults = (defaultRule?.weights as Record<string, number> | undefined) ?? BUILT_IN;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ranking rules"
        description="How products are ordered in listings and boosted in search. Search relevance always comes first."
        actions={
          canManage && (
            <>
              <Button variant="outline" onClick={() => recompute.mutate()} disabled={recompute.isPending}>
                <RefreshCw className="size-4" /> Recompute now
              </Button>
              <Button onClick={() => setEditing("new")}>
                <Plus className="size-4" /> New rule
              </Button>
            </>
          )
        }
      />
      {rules.error && <QueryError error={rules.error} onRetry={() => rules.refetch()} />}
      {rules.isLoading && <Skeleton className="h-48 w-full" />}
      <div className="grid gap-4 lg:grid-cols-2">
        {!defaultRule && rules.data && (
          <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
            <CardHeader className="flex flex-row items-start justify-between">
              <div>
                <CardTitle className="text-base">Built-in default</CardTitle>
                <CardDescription>Used for every category until you create a default rule.</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <WeightBars weights={BUILT_IN} />
            </CardContent>
          </Card>
        )}
        {rules.data?.map((r) => (
          <Card key={r.id} className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
            <CardHeader className="flex flex-row items-start justify-between gap-2">
              <div>
                <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                  {r.name}
                  <StatusBadge status={r.is_active ? "active" : "inactive"} />
                </CardTitle>
                <CardDescription>
                  {r.scope_key === "default" ? "Default for all categories" : `Category: ${catName.get(r.category_id ?? "") ?? "…"}`}
                  {r.description && ` · ${r.description}`}
                </CardDescription>
              </div>
              {canManage && (
                <IconButton size="icon-sm" variant="ghost" label={`Edit ${r.name}`} onClick={() => setEditing(r)}>
                  <Pencil className="size-4" />
                </IconButton>
              )}
            </CardHeader>
            <CardContent>
              <WeightBars weights={r.weights as Record<string, number>} />
              <p className="mt-3 text-xs text-ink-muted">Updated {formatDateTime(r.updated_at)}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <Explain />
      {editing && <RuleDialog rule={editing === "new" ? null : editing} defaults={defaults} onClose={() => setEditing(null)} />}
    </div>
  );
}
