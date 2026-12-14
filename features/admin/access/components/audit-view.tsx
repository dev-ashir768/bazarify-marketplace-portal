"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { FilterBar, SearchFilter, SelectFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { DataTable, type Column, type DataTableFilterApi } from "@/components/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useUrlState } from "@/hooks/use-url-state";
import { formatDateTime } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { listAuditLogs, type AuditLog } from "@/services/access.service";

const LIMIT = 50;
const RESOURCES = [
  "orders",
  "vendor-orders",
  "products",
  "providers",
  "sources",
  "stores",
  "categories",
  "images",
  "match-candidates",
  "reviews",
  "review-reports",
  "ranking-rules",
  "ranking",
  "recommendations",
  "users",
  "roles",
  "menus",
  "backups",
];

const columns: Column<AuditLog>[] = [
  {
    key: "when",
    header: "When",
    size: 160,
    cell: (l) => <span className="whitespace-nowrap text-ink-muted">{formatDateTime(l.created_at)}</span>,
  },
  {
    key: "who",
    header: "Who",
    size: 200,
    cell: (l) => (
      <span className="block truncate" title={l.actor_email ?? undefined}>
        {l.actor_email ?? "—"}
      </span>
    ),
  },
  {
    key: "action",
    header: "Action",
    size: 280,
    className: "overflow-hidden whitespace-normal",
    cell: (l) => (
      <code className="block break-all text-xs leading-snug" title={l.action}>
        {l.action}
      </code>
    ),
  },
  {
    key: "resource",
    header: "Resource",
    size: 220,
    className: "overflow-hidden whitespace-normal",
    cell: (l) => (
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-xs font-medium">{l.resource_type ?? "—"}</span>
        {l.resource_id ? (
          <span className="truncate font-mono text-[11px] leading-snug text-ink-muted" title={l.resource_id}>
            {l.resource_id}
          </span>
        ) : null}
      </div>
    ),
  },
  {
    key: "result",
    header: "Result",
    size: 88,
    cell: (l) => <StatusBadge tone={l.status_code < 400 ? "success" : "danger"} label={String(l.status_code)} />,
  },
];

export function AuditView() {
  const url = useUrlState();
  const [open, setOpen] = useState<AuditLog | null>(null);
  const [now] = useState(() => Date.now()); // fixed for the page's lifetime (render must stay pure)
  const daysAgo = (d: number) => new Date(now - d * 86_400_000).toISOString().slice(0, 10);
  const filters = {
    resource_type: url.get("resource"),
    resource_id: url.get("id"),
    since: url.get("since"),
    limit: url.getLimit(LIMIT),
    offset: url.getNumber("offset", 0),
  };
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: queryKeys.access.audit(filters),
    queryFn: () => listAuditLogs(filters),
    placeholderData: keepPreviousData,
  });
  const filterValues = {
    resource: filters.resource_type,
    id: filters.resource_id,
    since: filters.since,
  };
  const renderFilters = (f: DataTableFilterApi) => (
    <>
      <SelectFilter
        label="Resource"
        allLabel="All resources"
        value={f.values.resource}
        onChange={(resource) => f.set("resource", resource)}
        options={RESOURCES.map((r) => ({ value: r, label: r }))}
      />
      <SearchFilter value={f.values.id} onChange={(id) => f.set("id", id)} placeholder="Resource id" />
      <SelectFilter
        label="Since"
        allLabel="Any time"
        value={f.values.since}
        onChange={(since) => f.set("since", since)}
        options={[
          { value: daysAgo(1), label: "Last 24 hours" },
          { value: daysAgo(7), label: "Last 7 days" },
          { value: daysAgo(30), label: "Last 30 days" },
        ]}
      />
    </>
  );

  return (
    <div>
      <PageHeader title="Audit log" description="Every change made in the portal: who, what, when and the result. Secrets are masked." />
      {error ? (
        <>
          <FilterBar>
            {renderFilters({
              values: filterValues,
              set: (key, value) => url.set({ [key]: value }),
            })}
          </FilterBar>
          <QueryError error={error} onRetry={() => refetch()} />
        </>
      ) : (
        <DataTable
          persistKey="audit-log"
          toolbar={renderFilters}
          filterValues={filterValues}
          onApplyFilters={(next) => url.set({ resource: next.resource, id: next.id, since: next.since })}
          columns={columns}
          data={data?.items}
          getRowId={(l) => String(l.id)}
          onRowClick={setOpen}
          emptyMessage="No changes recorded."
          isLoading={isLoading}
          isFetching={isFetching}
          onRefetch={() => refetch()}
          activeFilterCount={[filters.resource_type, filters.resource_id, filters.since].filter(Boolean).length}
          pagination={{ total: data?.total, limit: filters.limit, offset: filters.offset, onOffset: (offset) => url.set({ offset }, { resetOffset: false }), onLimit: (limit) => url.set({ limit }) }}
        />
      )}
      {open && (
        <Sheet open onOpenChange={(o) => !o && setOpen(null)}>
          <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
            <SheetHeader>
              <SheetTitle>
                <code className="text-sm">{open.action}</code>
              </SheetTitle>
              <SheetDescription>
                {open.actor_email ?? "unknown"} · {formatDateTime(open.created_at)} · IP {open.ip ?? "—"} · HTTP {open.status_code}
              </SheetDescription>
            </SheetHeader>
            <div className="px-4 pb-6">
              <p className="mb-1 text-xs font-semibold tracking-wide text-ink-muted uppercase">Request body</p>
              <pre className="overflow-auto rounded-md bg-surface p-3 text-xs">{open.changes ? JSON.stringify(open.changes, null, 2) : "—"}</pre>
            </div>
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}
