"use client";

import { useEffect, useRef, useState } from "react";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { Pencil, Plus, RefreshCw, X } from "lucide-react";

import { DataTable, type Column, type DataTableFilterApi } from "@/components/data-table";

import { SearchFilter, SelectFilter } from "@/components/shared/filters";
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
import { listCategories } from "@/services/catalog.service";
import {
  explainRanking,
  FACTORS,
  listRankings,
  listRules,
  recomputeRankings,
  type RankedProduct,
  type RankingRule,
} from "@/services/ranking.service";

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

const LIMIT = 25;

/** Score, rule and every factor's share for one product. */
function ExplainPanel({ productId, onClose }: { productId: string; onClose: () => void }) {
  const ex = useQuery({ queryKey: queryKeys.ranking.explain(productId), queryFn: () => explainRanking(productId) });
  const e = ex.data;
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [productId]);
  return (
    <div ref={box} className="relative scroll-mt-24 rounded-xl bg-surface/60 p-4 ring-1 ring-border/60">
      <IconButton label="Close" onClick={onClose} className="absolute top-2 right-2">
        <X className="size-4" />
      </IconButton>
      {ex.error && <QueryError error={ex.error} />}
      {ex.isLoading && <Skeleton className="h-40 w-full" />}
      {e && (
        <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
          <div className="rounded-xl bg-white p-4">
            <p className="text-xs text-ink-muted">Score</p>
            <p className="font-price text-4xl font-semibold">{e.score.toFixed(3)}</p>
            <p className="mt-2 text-xs text-ink-muted">Rule: {e.rule?.name ?? "built-in default"}</p>
            <p className="text-xs text-ink-muted">Computed {formatDateTime(e.computed_at)}</p>
          </div>
          <div className="space-y-1.5 pr-8">
            {Object.keys(e.contributions)
              .sort((a, b) => (e.contributions[b] as number) - (e.contributions[a] as number))
              .map((f) => {
                const c = e.contributions[f] as number;
                return (
                  <div key={f} className="grid grid-cols-[150px_1fr_130px] items-center gap-2 text-xs">
                    <span className="truncate">{humanize(f)}</span>
                    <span className="h-2 rounded-full bg-white">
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
    </div>
  );
}

/** All ranked products, best first: scan the order, click one to see why it sits there. */
function RankedProducts({ categories }: { categories: { id: string; name: string; path: string }[] }) {
  const [q, setQ] = useState<string | undefined>();
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [sort, setSort] = useState<string | undefined>();
  const [limit, setLimit] = useState(LIMIT);
  const [offset, setOffset] = useState(0);
  const [pid, setPid] = useState<string | null>(null);
  const params = { q, category_id: categoryId, sort: sort ?? "score_desc", limit, offset };
  const list = useQuery({
    queryKey: queryKeys.ranking.list(params),
    queryFn: () => listRankings(params),
    placeholderData: keepPreviousData,
  });
  const set = (fn: () => void) => {
    fn();
    setOffset(0);
  };
  const columns: Column<RankedProduct>[] = [
    {
      key: "rank",
      header: "#",
      cell: (r) => <span className="text-ink-muted tabular-nums">{(list.data?.items.indexOf(r) ?? 0) + offset + 1}</span>,
    },
    {
      key: "product",
      header: "Product",
      cell: (r) => (
        <div className="flex items-center gap-3">
          <Thumb src={r.image_url} />
          <div className="min-w-0">
            <p className="line-clamp-1 max-w-sm font-medium">{r.title}</p>
            <p className="text-xs text-ink-muted">
              {r.category ?? "Uncategorized"}
              {!r.in_stock && " · out of stock"}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "score",
      header: "Score",
      cell: (r) => (
        <div className="flex min-w-28 items-center gap-2">
          <span className="h-2 flex-1 rounded-full bg-surface">
            <span className="block h-2 rounded-full bg-brand" style={{ width: `${Math.min(100, r.score * 100)}%` }} />
          </span>
          <span className="font-medium tabular-nums">{r.score.toFixed(3)}</span>
        </div>
      ),
    },
    {
      key: "why",
      header: "Biggest factors",
      cell: (r) => (
        <div className="flex flex-wrap gap-1">
          {r.top_factors.length === 0 && <span className="text-xs text-ink-muted">no signal yet</span>}
          {r.top_factors.map((f) => (
            <span key={f.factor} className="rounded-md bg-surface px-1.5 py-0.5 text-[11px] text-ink-muted ring-1 ring-border/50">
              {humanize(f.factor)} +{f.contribution.toFixed(2)}
            </span>
          ))}
        </div>
      ),
    },
    { key: "rule", header: "Rule", cell: (r) => r.rule ?? "Default" },
  ];
  const filterValues = { q, category: categoryId, sort };
  const toolbar = (f: DataTableFilterApi) => (
    <>
      <SearchFilter value={f.values.q} onChange={(v) => f.set("q", v)} placeholder="Search a product" />
      <SelectFilter
        label="Category"
        allLabel="All categories"
        value={f.values.category}
        onChange={(v) => f.set("category", v)}
        options={categories.map((c) => ({ value: c.id, label: c.path.includes("/") ? `↳ ${c.name}` : c.name }))}
      />
      <SelectFilter
        label="Order"
        allLabel="Highest score first"
        value={f.values.sort}
        onChange={(v) => f.set("sort", v)}
        options={[{ value: "score_asc", label: "Lowest score first" }]}
      />
    </>
  );
  const apply = (next: Record<string, string | undefined>) =>
    set(() => {
      setQ(next.q || undefined);
      setCategoryId(next.category || undefined);
      setSort(next.sort || undefined);
    });
  return (
    <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
      <CardHeader>
        <CardTitle className="text-base">Why does a product rank where it does?</CardTitle>
        <CardDescription>
          Every product in ranking order, with the factors that lift it most. Click a row for the full breakdown.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {pid && <ExplainPanel productId={pid} onClose={() => setPid(null)} />}
        {list.error ? (
          <QueryError error={list.error} onRetry={() => list.refetch()} />
        ) : (
          <DataTable
            persistKey="ranking-products"
            toolbar={toolbar}
            filterValues={filterValues}
            onApplyFilters={apply}
            columns={columns}
            data={list.data?.items}
            getRowId={(r) => r.product_id}
            onRowClick={(r) => setPid(r.product_id === pid ? null : r.product_id)}
            emptyMessage={q || categoryId ? "No ranked products match." : "No rankings yet. Use Recompute now."}
            isLoading={list.isLoading}
            isFetching={list.isFetching}
            onRefetch={() => list.refetch()}
            activeFilterCount={[q, categoryId, sort].filter(Boolean).length}
            pagination={{
              total: list.data?.total,
              limit,
              offset,
              onOffset: setOffset,
              onLimit: (l) => set(() => setLimit(l)),
            }}
          />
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
      <RankedProducts categories={categories.data ?? []} />
      {editing && <RuleDialog rule={editing === "new" ? null : editing} defaults={defaults} onClose={() => setEditing(null)} />}
    </div>
  );
}
