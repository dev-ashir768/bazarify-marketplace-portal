"use client";

import Link from "next/link";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, X } from "lucide-react";

import { FilterBar, SelectFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { Pager } from "@/components/shared/pager";
import { QueryError } from "@/components/shared/query-error";
import { StatusBadge } from "@/components/shared/status-badge";
import { Thumb } from "@/components/shared/thumb";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { portalHref } from "@/config/routes";
import { useCan } from "@/features/auth/hooks/use-session";
import { useUrlState } from "@/hooks/use-url-state";
import { toApiError } from "@/lib/api-error";
import { formatDateTime, formatPercent, formatPrice, humanize } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { approveMatch, listMatches, rejectMatch, type MatchCandidate } from "@/services/catalog.service";
import type { Schema } from "@/types";

const LIMIT = 20;

function ProductSide({ label, p }: { label: string; p: Schema<"ProductListItem"> }) {
  return (
    <Link href={`${portalHref("/catalog/products")}/${p.id}`} className="flex min-w-0 flex-1 gap-3 rounded-xl bg-surface p-3 hover:ring-1 hover:ring-brand/40">
      <Thumb src={p.image_url} className="size-16" />
      <div className="min-w-0">
        <p className="text-[11px] font-semibold tracking-wide text-ink-muted uppercase">{label}</p>
        <p className="line-clamp-2 text-sm font-medium">{p.title}</p>
        <p className="text-xs text-ink-muted">
          {[p.brand?.name, p.category?.name].filter(Boolean).join(" · ") || "—"} · from {formatPrice(p.min_price)} · {p.offer_count} offer
          {p.offer_count === 1 ? "" : "s"}
        </p>
      </div>
    </Link>
  );
}

function reasonText(k: string, v: unknown) {
  if (k === "title_similarity") return `title ${formatPercent(Number(v))} similar`;
  return `${humanize(k)} ${String(v)}`;
}

/** One card per product pair; a pair can have one candidate per vendor offer (variant). */
function Candidate({ group }: { group: MatchCandidate[] }) {
  const c = group[0];
  const pendingIds = group.filter((g) => g.status === "pending").map((g) => g.id);
  const qc = useQueryClient();
  const canManage = useCan("catalog:manage");
  const done = () => {
    qc.invalidateQueries({ queryKey: ["catalog", "matches"] });
    qc.invalidateQueries({ queryKey: ["catalog", "products"] });
    qc.invalidateQueries({ queryKey: queryKeys.analytics.overview() });
  };
  const onError = (e: unknown) => toast.add({ title: "Action failed", description: toApiError(e).display, type: "error" });
  const approve = useMutation({ mutationFn: async () => { for (const id of pendingIds) await approveMatch(id); }, onSuccess: () => { done(); toast.add({ title: "Merged: the offer now belongs to the existing product", type: "success" }); }, onError });
  const reject = useMutation({ mutationFn: async () => { for (const id of pendingIds) await rejectMatch(id); }, onSuccess: () => { done(); toast.add({ title: "Kept as separate products", type: "success" }); }, onError });
  const busy = approve.isPending || reject.isPending;
  return (
    <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold">{formatPercent(c.confidence)} match</span>
            {group.length > 1 && <span className="text-xs text-ink-muted">{group.length} offers</span>}
            {Object.entries(c.reasons ?? {}).map(([k, v]) => (
              <StatusBadge key={k} tone={String(v) === "different" ? "danger" : "neutral"} label={reasonText(k, v)} />
            ))}
          </p>
          <span className="flex items-center gap-2 text-xs text-ink-muted">
            <StatusBadge status={c.status} /> {formatDateTime(c.reviewed_at ?? c.created_at)}
          </span>
        </div>
        <div className="flex flex-col gap-3 md:flex-row">
          <ProductSide label="New from vendor" p={c.source_product} />
          <ProductSide label="Existing product" p={c.target_product} />
        </div>
        {canManage && pendingIds.length > 0 && (
          <div className="flex gap-2">
            <Button size="sm" onClick={() => approve.mutate()} disabled={busy}>
              <Check className="size-4" /> Same product: merge
            </Button>
            <Button size="sm" variant="outline" onClick={() => reject.mutate()} disabled={busy}>
              <X className="size-4" /> Different products
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function groupPairs(items: MatchCandidate[]): MatchCandidate[][] {
  const groups = new Map<string, MatchCandidate[]>();
  for (const c of items) {
    const key = `${c.source_product.id}:${c.target_product.id}:${c.status}`;
    groups.set(key, [...(groups.get(key) ?? []), c]);
  }
  return [...groups.values()];
}

export function MatchesView() {
  const url = useUrlState();
  const status = url.get("status") ?? "pending";
  const filters = { status, limit: LIMIT, offset: url.getNumber("offset", 0) };
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: queryKeys.catalog.matches(filters),
    queryFn: () => listMatches(filters),
    placeholderData: keepPreviousData,
  });
  return (
    <div>
      <PageHeader
        title="Match review"
        description="Products from different vendors that might be the same item. Merging puts both offers on one product page."
      />
      <FilterBar>
        <SelectFilter
          label="Status"
          allLabel="Pending"
          value={status === "pending" ? undefined : status}
          onChange={(s) => url.set({ status: s })}
          options={[
            { value: "approved", label: "Merged" },
            { value: "rejected", label: "Kept separate" },
          ]}
        />
      </FilterBar>
      {error && <QueryError error={error} onRetry={() => refetch()} />}
      {isLoading && <Skeleton className="h-40 w-full" />}
      {data?.items.length === 0 && (
        <p className="rounded-lg border border-border bg-background p-8 text-center text-sm text-ink-muted">
          {status === "pending" ? "Nothing to review. New possible duplicates appear here after syncs." : "Nothing here."}
        </p>
      )}
      <div className="space-y-3">
        {groupPairs(data?.items ?? []).map((g) => (
          <Candidate key={g[0].id} group={g} />
        ))}
      </div>
      <Pager total={data?.total} limit={LIMIT} offset={filters.offset} onOffset={(offset) => url.set({ offset }, { resetOffset: false })} />
    </div>
  );
}
