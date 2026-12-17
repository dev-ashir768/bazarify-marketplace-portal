"use client";

import { useQuery } from "@tanstack/react-query";

import { SelectFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { useUrlState } from "@/hooks/use-url-state";
import { queryKeys } from "@/lib/query-keys";
import { liveOptions } from "@/lib/filter-options";
import { listProviders } from "@/services/providers.service";

import { SyncJobSheet } from "./sync-job-sheet";
import { SyncJobsTable } from "./sync-jobs-table";

const STATUSES = ["pending", "running", "succeeded", "failed"];

export function SyncJobsPage() {
  const url = useUrlState();
  const providers = useQuery({ queryKey: queryKeys.providers.list(), queryFn: listProviders });
  const job = url.get("job") ?? null;
  const filterValues = { vendor: url.get("vendor"), status: url.get("status") };
  return (
    <div>
      <PageHeader title="Sync jobs" description="Product syncs from vendor APIs: scheduled and manual. Click a job for its log." />
      <SyncJobsTable
        providerId={url.get("vendor")}
        status={url.get("status")}
        offset={url.getNumber("offset", 0)}
        limit={url.getLimit(20)}
        onOffset={(offset) => url.set({ offset }, { resetOffset: false })}
        onLimit={(limit) => url.set({ limit })}
        onOpen={(id) => url.set({ job: id }, { resetOffset: false })}
        providers={providers.data ?? []}
        filterValues={filterValues}
        activeFilterCount={Object.values(filterValues).filter(Boolean).length}
        onApplyFilters={(v) => url.set({ vendor: v.vendor, status: v.status })}
        toolbar={(f) => (
          <>
            <SelectFilter
              label="Vendor"
              allLabel="All vendors"
              value={f.values.vendor}
              onChange={(vendor) => f.set("vendor", vendor)}
              options={liveOptions(providers.data, (p) => p.is_active, f.values.vendor)}
            />
            <SelectFilter
              label="Status"
              allLabel="All statuses"
              value={f.values.status}
              onChange={(status) => f.set("status", status)}
              options={STATUSES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))}
            />
          </>
        )}
      />
      <SyncJobSheet jobId={job} onOpenChange={(o) => !o && url.set({ job: undefined }, { resetOffset: false })} />
    </div>
  );
}
