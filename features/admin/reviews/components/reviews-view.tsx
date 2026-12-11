"use client";

import { useState } from "react";
import Link from "next/link";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, EyeOff, Flag, History, Star, X } from "lucide-react";

import { OutlinedTextarea } from "@/components/shared/outlined-field";
import { FilterBar, SelectFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { Pager } from "@/components/shared/pager";
import { QueryError } from "@/components/shared/query-error";
import { Segmented } from "@/components/shared/segmented";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { portalHref } from "@/config/routes";
import { useCan } from "@/features/auth/hooks/use-session";
import { useUrlState } from "@/hooks/use-url-state";
import { toApiError } from "@/lib/api-error";
import { formatDateTime, humanize } from "@/lib/format";
import { mediaSrc } from "@/lib/media";
import { queryKeys } from "@/lib/query-keys";
import {
  getModerationLogs,
  listReports,
  listReviews,
  moderateReview,
  resolveReport,
  type AdminReview,
  type Report,
} from "@/services/reviews.service";

const LIMIT = 20;

function Stars({ n }: { n: number }) {
  return (
    <span className="inline-flex" aria-label={`${n} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={`size-4 ${i < n ? "fill-rating text-rating" : "text-rating-empty"}`} />
      ))}
    </span>
  );
}

type Action = { kind: "moderate"; action: "approve" | "reject" | "hide" } | { kind: "report"; action: "uphold" | "dismiss" };

function ReasonDialog({ title, onConfirm, onClose, busy }: { title: string; onConfirm: (reason?: string) => void; onClose: () => void; busy: boolean }) {
  const [reason, setReason] = useState("");
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>The reason is kept in the moderation log.</DialogDescription>
        </DialogHeader>
        <OutlinedTextarea id="moderation-reason" label="Reason (optional)" name="reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button disabled={busy} onClick={() => onConfirm(reason.trim() || undefined)}>Confirm</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Logs({ id }: { id: string }) {
  const { data, isLoading } = useQuery({ queryKey: queryKeys.reviews.logs(id), queryFn: () => getModerationLogs(id) });
  if (isLoading) return <Skeleton className="h-10 w-full" />;
  if (!data?.length) return <p className="text-xs text-ink-muted">No moderation actions yet.</p>;
  return (
    <ul className="space-y-1 text-xs text-ink-muted">
      {data.map((l) => (
        <li key={l.id}>
          {formatDateTime(l.created_at)} · {humanize(l.action)}
          {l.from_status && ` (${l.from_status} → ${l.to_status})`}
          {l.reason && ` · “${l.reason}”`}
        </li>
      ))}
    </ul>
  );
}

function ReviewCard({ r, report }: { r: AdminReview; report?: Report }) {
  const qc = useQueryClient();
  const canModerate = useCan("reviews:moderate");
  const [pending, setPending] = useState<Action | null>(null);
  const [showLogs, setShowLogs] = useState(false);
  const run = useMutation({
    mutationFn: async ({ a, reason }: { a: Action; reason?: string }) =>
      a.kind === "moderate" ? moderateReview(r.id, { action: a.action, reason }) : resolveReport(report!.id, { action: a.action, reason }),
    onSuccess: (_, { a }) => {
      qc.invalidateQueries({ queryKey: queryKeys.reviews.all });
      qc.invalidateQueries({ queryKey: queryKeys.analytics.overview() });
      toast.add({ title: a.kind === "report" ? `Report ${a.action === "uphold" ? "upheld: review hidden" : "dismissed"}` : `Review ${a.action === "approve" ? "approved" : a.action === "reject" ? "rejected" : "hidden"}`, type: "success" });
      setPending(null);
    },
    onError: (e) => toast.add({ title: "Action failed", description: toApiError(e).display, type: "error" }),
  });
  const go = (a: Action) => (a.action === "approve" || a.action === "dismiss" ? run.mutate({ a }) : setPending(a));

  return (
    <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex flex-wrap items-center gap-2">
            <Stars n={r.rating} />
            <StatusBadge status={r.status} />
            {r.open_report_count > 0 && <StatusBadge tone="danger" label={`${r.open_report_count} report${r.open_report_count > 1 ? "s" : ""}`} />}
            {r.source === "imported" && <StatusBadge label={`Imported${r.attribution ? ` · ${r.attribution.source_name}` : ""}`} />}
          </span>
          <span className="text-xs text-ink-muted">
            {r.author} · {formatDateTime(r.created_at)} · <Link className="text-brand" href={`${portalHref("/catalog/products")}/${r.product_id}`}>product</Link>
          </span>
        </div>
        {report && (
          <p className="flex items-start gap-2 rounded-md bg-sale-soft px-3 py-2 text-sm text-sale">
            <Flag className="mt-0.5 size-3.5 shrink-0" />
            Reported as {humanize(report.reason)}
            {report.comment && `: “${report.comment}”`} · {formatDateTime(report.created_at)}
          </p>
        )}
        <div>
          {r.title && <p className="font-medium">{r.title}</p>}
          <p className="text-sm whitespace-pre-line text-ink">{r.body}</p>
        </div>
        {r.images.length > 0 && (
          <div className="flex gap-2">
            {r.images.map((img) => (
              // eslint-disable-next-line @next/next/no-img-element -- review photos from our API
              <img key={img.id} src={mediaSrc(img.url)} alt="" className="size-20 rounded-md object-cover ring-1 ring-border" />
            ))}
          </div>
        )}
        {r.moderation_reason && <p className="text-xs text-ink-muted">Moderation note: {r.moderation_reason}</p>}
        <div className="flex flex-wrap items-center gap-2">
          {canModerate && report && (
            <>
              <Button size="sm" variant="destructive" disabled={run.isPending} onClick={() => go({ kind: "report", action: "uphold" })}>
                <EyeOff className="size-3.5" /> Uphold: hide review
              </Button>
              <Button size="sm" variant="outline" disabled={run.isPending} onClick={() => go({ kind: "report", action: "dismiss" })}>
                Dismiss report
              </Button>
            </>
          )}
          {canModerate && !report && (
            <>
              {r.status !== "approved" && (
                <Button size="sm" disabled={run.isPending} onClick={() => go({ kind: "moderate", action: "approve" })}>
                  <Check className="size-3.5" /> Approve
                </Button>
              )}
              {r.status === "pending" && (
                <Button size="sm" variant="outline" disabled={run.isPending} onClick={() => go({ kind: "moderate", action: "reject" })}>
                  <X className="size-3.5" /> Reject
                </Button>
              )}
              {r.status === "approved" && (
                <Button size="sm" variant="outline" disabled={run.isPending} onClick={() => go({ kind: "moderate", action: "hide" })}>
                  <EyeOff className="size-3.5" /> Hide
                </Button>
              )}
            </>
          )}
          <Button size="sm" variant="ghost" onClick={() => setShowLogs((v) => !v)}>
            <History className="size-3.5" /> History
          </Button>
        </div>
        {showLogs && <Logs id={r.id} />}
      </CardContent>
      {pending && (
        <ReasonDialog
          title={pending.action === "uphold" ? "Hide this review" : `${humanize(pending.action)} this review`}
          busy={run.isPending}
          onClose={() => setPending(null)}
          onConfirm={(reason) => run.mutate({ a: pending, reason })}
        />
      )}
    </Card>
  );
}

function Queue() {
  const url = useUrlState();
  const status = url.get("status") ?? "pending";
  const filters = {
    status: status === "all" ? undefined : status,
    reported: url.get("reported") === "1" ? true : undefined,
    product_id: url.get("product"),
    limit: LIMIT,
    offset: url.getNumber("offset", 0),
  };
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: queryKeys.reviews.list(filters),
    queryFn: () => listReviews(filters),
    placeholderData: keepPreviousData,
  });
  return (
    <>
      <FilterBar>
        <SelectFilter
          label="Status"
          allLabel="Waiting for review"
          value={status === "pending" ? undefined : status}
          onChange={(s) => url.set({ status: s })}
          options={[
            { value: "approved", label: "Approved" },
            { value: "rejected", label: "Rejected" },
            { value: "hidden", label: "Hidden" },
            { value: "all", label: "All reviews" },
          ]}
        />
        <SelectFilter label="Reported" allLabel="Reported or not" value={url.get("reported")} onChange={(v) => url.set({ reported: v })} options={[{ value: "1", label: "Has open reports" }]} />
      </FilterBar>
      {error && <QueryError error={error} onRetry={() => refetch()} />}
      {isLoading && <Skeleton className="h-40 w-full" />}
      {data?.items.length === 0 && <p className="rounded-lg border border-border bg-background p-8 text-center text-sm text-ink-muted">{status === "pending" ? "Nothing waiting. New reviews appear here when moderation is on." : "No reviews."}</p>}
      <div className="space-y-3">{data?.items.map((r) => <ReviewCard key={r.id} r={r} />)}</div>
      <Pager total={data?.total} limit={LIMIT} offset={filters.offset} onOffset={(offset) => url.set({ offset }, { resetOffset: false })} />
    </>
  );
}

function Reports() {
  const url = useUrlState();
  const filters = { status: "open", limit: LIMIT, offset: url.getNumber("offset", 0) };
  const reports = useQuery({ queryKey: queryKeys.reviews.reports(filters), queryFn: () => listReports(filters), placeholderData: keepPreviousData });
  const ids = [...new Set((reports.data?.items ?? []).map((r) => r.review_id))];
  // Reported reviews, fetched once for the page (reviews with open reports).
  const reviews = useQuery({
    queryKey: queryKeys.reviews.list({ reported: true, limit: 200, offset: 0 }),
    queryFn: () => listReviews({ reported: true, limit: 200, offset: 0 }),
    enabled: ids.length > 0,
  });
  const byId = new Map((reviews.data?.items ?? []).map((r) => [r.id, r]));
  if (reports.error) return <QueryError error={reports.error} onRetry={() => reports.refetch()} />;
  if (reports.isLoading) return <Skeleton className="h-40 w-full" />;
  return (
    <>
      {reports.data?.items.length === 0 && <p className="rounded-lg border border-border bg-background p-8 text-center text-sm text-ink-muted">No open reports.</p>}
      <div className="space-y-3">
        {reports.data?.items.map((rep) => {
          const r = byId.get(rep.review_id);
          return r ? <ReviewCard key={rep.id} r={r} report={rep} /> : <Skeleton key={rep.id} className="h-32 w-full" />;
        })}
      </div>
      <Pager total={reports.data?.total} limit={LIMIT} offset={filters.offset} onOffset={(offset) => url.set({ offset }, { resetOffset: false })} />
    </>
  );
}

export function ReviewsView() {
  const url = useUrlState();
  const tab = url.get("tab") === "reports" ? "reports" : "queue";
  return (
    <div>
      <PageHeader
        title="Reviews"
        description="Moderate customer reviews and act on reports from shoppers."
        actions={
          <Segmented
            label="View"
            value={tab}
            onChange={(t) => url.set({ tab: t === "queue" ? undefined : t, status: undefined, reported: undefined })}
            options={[
              { value: "queue", label: "Reviews" },
              { value: "reports", label: "Open reports" },
            ]}
          />
        }
      />
      {tab === "queue" ? <Queue /> : <Reports />}
    </div>
  );
}
