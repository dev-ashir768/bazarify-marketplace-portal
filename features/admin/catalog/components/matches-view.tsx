"use client";

import Link from "next/link";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, CircleCheck, X } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { ServerFooter } from "@/components/data-table/data-table-pagination";
import { Segmented } from "@/components/shared/segmented";
import { QueryError } from "@/components/shared/query-error";
import { StatusBadge } from "@/components/shared/status-badge";
import { Thumb } from "@/components/shared/thumb";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { portalHref } from "@/config/routes";
import { useCan } from "@/features/auth/hooks/use-session";
import { useUrlState } from "@/hooks/use-url-state";
import { toApiError } from "@/lib/api-error";
import { formatDateTime, formatNumber, formatPercent, formatPrice, humanize } from "@/lib/format";
import { cn } from "@/lib/utils";
import { queryKeys } from "@/lib/query-keys";
import { approveMatch, listMatches, rejectMatch, type MatchCandidate } from "@/services/catalog.service";
import type { Schema } from "@/types";

const LIMIT = 20;
const TABS = [
  { value: "pending", label: "To review" },
  { value: "approved", label: "Merged" },
  { value: "rejected", label: "Kept separate" },
];

function ProductSide({ label, p }: { label: string; p: Schema<"ProductListItem"> }) {
  return (
    <Link
      href={`${portalHref("/catalog/products")}/${p.id}`}
      className="flex min-w-0 flex-1 gap-3 rounded-lg border border-border p-3 transition-colors hover:border-brand/40 hover:bg-surface/60"
    >
      <Thumb src={p.image_url} className="size-16" />
      <div className="min-w-0">
        <p className="text-[11px] font-semibold tracking-wide text-ink-muted uppercase">{label}</p>
        <p className="line-clamp-2 text-sm font-medium">{p.title}</p>
        <p className="text-xs text-ink-muted">
          {p.category?.name ?? "Uncategorized"} · from {formatPrice(p.min_price)} · {formatNumber(p.offer_count)} offer
          {p.offer_count === 1 ? "" : "s"}
        </p>
      </div>
    </Link>
  );
}

/** What made the system think these two are the same item, in plain words. */
function reason(k: string, v: unknown): { label: string; tone: "success" | "danger" | "neutral" } {
  if (k === "title_similarity") return { label: `Title ${formatPercent(Number(v))} similar`, tone: Number(v) >= 0.8 ? "success" : "neutral" };
  if (k === "barcode") return v === "different" ? { label: "Barcodes differ", tone: "danger" } : { label: "Same barcode", tone: "success" };
  if (k === "sku") return { label: "Same SKU", tone: "success" };
  return { label: `${humanize(k)}: ${String(v)}`, tone: "neutral" };
}

/** One row per product pair; a pair can have one candidate per vendor offer (variant). */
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
  const approve = useMutation({
    mutationFn: async () => {
      for (const id of pendingIds) await approveMatch(id);
    },
    onSuccess: () => {
      done();
      toast.add({ title: "Merged", description: "The offer now belongs to the existing product.", type: "success" });
    },
    onError,
  });
  const reject = useMutation({
    mutationFn: async () => {
      for (const id of pendingIds) await rejectMatch(id);
    },
    onSuccess: () => {
      done();
      toast.add({ title: "Kept as separate products", type: "success" });
    },
    onError,
  });
  const busy = approve.isPending || reject.isPending;
  const strong = c.confidence >= 0.8;
  return (
    <li className="space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={cn(
            "rounded-md px-2 py-0.5 text-xs font-semibold ring-1",
            strong ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20" : "bg-amber-50 text-amber-700 ring-amber-600/20",
          )}
        >
          {formatPercent(c.confidence)} match
        </span>
        {Object.entries(c.reasons ?? {}).map(([k, v]) => {
          const r = reason(k, v);
          return <StatusBadge key={k} tone={r.tone} label={r.label} />;
        })}
        {group.length > 1 && <span className="text-xs text-ink-muted">{group.length} vendor offers</span>}
        <span className="ml-auto flex items-center gap-2 text-xs text-ink-muted">
          {c.status !== "pending" && <StatusBadge status={c.status} />}
          {formatDateTime(c.reviewed_at ?? c.created_at)}
        </span>
      </div>
      <div className="flex flex-col items-stretch gap-2 md:flex-row md:items-center">
        <ProductSide label="New from vendor" p={c.source_product} />
        <ArrowRight className="hidden size-4 shrink-0 text-ink-muted md:block" aria-hidden />
        <ProductSide label="Existing product" p={c.target_product} />
      </div>
      {canManage && pendingIds.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => approve.mutate()} disabled={busy}>
            <Check className="size-4" /> Same product: merge
          </Button>
          <Button size="sm" variant="outline" onClick={() => reject.mutate()} disabled={busy}>
            <X className="size-4" /> Different products
          </Button>
        </div>
      )}
    </li>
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
  const filters = { status, limit: url.getLimit(LIMIT), offset: url.getNumber("offset", 0) };
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: queryKeys.catalog.matches(filters),
    queryFn: () => listMatches(filters),
    placeholderData: keepPreviousData,
  });
  const groups = groupPairs(data?.items ?? []);
  return (
    <div>
      <PageHeader
        title="Match review"
        description="Products from different vendors that might be the same item. Merging puts both offers on one product page."
        actions={
          <Segmented
            label="Status"
            value={status}
            options={TABS}
            onChange={(s) => url.set({ status: s === "pending" ? undefined : s })}
          />
        }
      />
      <div className="overflow-hidden rounded-lg border border-border bg-background">
        {error ? (
          <div className="p-4">
            <QueryError error={error} onRetry={() => refetch()} />
          </div>
        ) : isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-36 w-full rounded-lg" />
            ))}
          </div>
        ) : groups.length === 0 ? (
          <Empty className="py-14">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CircleCheck />
              </EmptyMedia>
              <EmptyTitle>{status === "pending" ? "Nothing to review" : "Nothing here"}</EmptyTitle>
              <EmptyDescription>
                {status === "pending" ? "New possible duplicates appear here after vendor syncs." : "No matches with this status yet."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className={cn("divide-y divide-border", isFetching && "opacity-60")}>
            {groups.map((g) => (
              <Candidate key={g[0].id} group={g} />
            ))}
          </ul>
        )}
        <ServerFooter
          unit="matches"
          total={data?.total}
          limit={filters.limit}
          offset={filters.offset}
          onOffset={(offset) => url.set({ offset }, { resetOffset: false })}
          onLimit={(limit) => url.set({ limit })}
        />
      </div>
    </div>
  );
}
