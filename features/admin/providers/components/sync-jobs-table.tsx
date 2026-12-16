"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { QueryError } from "@/components/shared/query-error";
import { DataTable, type Column, type DataTableFilterApi } from "@/components/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatDateTime, formatNumber } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { listSyncJobs, type Provider, type SyncJob } from "@/services/providers.service";

function duration(j: SyncJob) {
  if (!j.started_at || !j.finished_at) return "—";
  const s = Math.round((new Date(j.finished_at).getTime() - new Date(j.started_at).getTime()) / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

export function SyncJobsTable({
  providerId,
  status,
  offset,
  limit = 20,
  onOffset,
  onLimit,
  onOpen,
  providers,
  toolbar,
  filterValues,
  onApplyFilters,
  activeFilterCount,
}: {
  providerId?: string;
  status?: string;
  offset: number;
  limit?: number;
  onOffset: (o: number) => void;
  onLimit?: (limit: number) => void;
  onOpen: (jobId: string) => void;
  providers?: Provider[];
  /** Page-level filters (Filters sheet). Omit for a plain embedded table. */
  toolbar?: (api: DataTableFilterApi) => React.ReactNode;
  filterValues?: Record<string, string | undefined>;
  onApplyFilters?: (values: Record<string, string | undefined>) => void;
  activeFilterCount?: number;
}) {
  const filters = { provider_id: providerId, status, limit, offset };
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: queryKeys.providers.jobs(filters),
    queryFn: () => listSyncJobs(filters),
    placeholderData: keepPreviousData,
    refetchInterval: (q) => (q.state.data?.items.some((j) => j.status === "pending" || j.status === "running") ? 3000 : false),
  });
  const names = new Map((providers ?? []).map((p) => [p.id, p.name]));
  const columns: Column<SyncJob>[] = [
    ...(providers ? [{ key: "vendor", header: "Vendor", cell: (j: SyncJob) => names.get(j.provider_id) ?? "—" }] : []),
    { key: "status", header: "Status", cell: (j) => <StatusBadge status={j.status} /> },
    { key: "type", header: "Type", cell: (j) => `${j.sync_type} · ${j.trigger}` },
    { key: "seen", header: "Products", align: "right", cell: (j) => formatNumber(j.items_seen) },
    { key: "changes", header: "New / changed / removed", align: "right", cell: (j) => `${j.items_created} / ${j.items_updated} / ${j.items_removed}` },
    { key: "dur", header: "Took", align: "right", cell: duration },
    { key: "at", header: "Started", cell: (j) => <span className="text-ink-muted">{formatDateTime(j.started_at ?? j.created_at)}</span> },
  ];
  if (error) return <QueryError error={error} onRetry={() => refetch()} />;
  return (
    <DataTable
      persistKey="sync-jobs"
      columns={columns}
      data={data?.items}
      getRowId={(j) => j.id}
      onRowClick={(j) => onOpen(j.id)}
      emptyMessage="No sync jobs yet."
      isLoading={isLoading}
      isFetching={isFetching}
      onRefetch={() => refetch()}
      toolbar={toolbar}
      filterValues={filterValues}
      onApplyFilters={onApplyFilters}
      activeFilterCount={activeFilterCount}
      pagination={{ total: data?.total, limit, offset, onOffset, onLimit }}
    />
  );
}
