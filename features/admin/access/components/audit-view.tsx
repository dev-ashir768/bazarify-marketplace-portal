"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { FilterBar, SearchFilter, SelectFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { DataTable, type Column } from "@/components/data-table";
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
  "brands",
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
  { key: "when", header: "When", cell: (l) => <span className="whitespace-nowrap text-ink-muted">{formatDateTime(l.created_at)}</span> },
  { key: "who", header: "Who", cell: (l) => l.actor_email ?? "—" },
  { key: "action", header: "Action", cell: (l) => <code className="text-xs">{l.action}</code> },
  {
    key: "resource",
    header: "Resource",
    cell: (l) => (
      <span className="text-xs">
        {l.resource_type ?? "—"}
        {l.resource_id && <span className="block text-ink-muted">{l.resource_id}</span>}
      </span>
    ),
  },
  {
    key: "result",
    header: "Result",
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
  const filterControls = (
    <>
      <SelectFilter
        label="Resource"
        allLabel="All resources"
        value={filters.resource_type}
        onChange={(resource) => url.set({ resource })}
        options={RESOURCES.map((r) => ({ value: r, label: r }))}
      />
      <SearchFilter value={filters.resource_id} onChange={(id) => url.set({ id })} placeholder="Resource id" />
      <SelectFilter
        label="Since"
        allLabel="Any time"
        value={filters.since}
        onChange={(since) => url.set({ since })}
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
          <FilterBar>{filterControls}</FilterBar>
          <QueryError error={error} onRetry={() => refetch()} />
        </>
      ) : (
        <DataTable
          persistKey="audit-log"
          toolbar={filterControls}
          columns={columns}
          data={data?.items}
          getRowId={(l) => String(l.id)}
          onRowClick={setOpen}
          emptyMessage="No changes recorded."
          isLoading={isLoading}
          isFetching={isFetching}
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
