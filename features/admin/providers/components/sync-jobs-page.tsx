"use client";

import { useQuery } from "@tanstack/react-query";

import { FilterBar, SelectFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { useUrlState } from "@/hooks/use-url-state";
import { queryKeys } from "@/lib/query-keys";
import { listProviders } from "@/services/providers.service";

import { SyncJobSheet } from "./sync-job-sheet";
import { SyncJobsTable } from "./sync-jobs-table";

export function SyncJobsPage() {
  const url = useUrlState();
  const providers = useQuery({ queryKey: queryKeys.providers.list(), queryFn: listProviders });
  const job = url.get("job") ?? null;
  return (
    <div>
      <PageHeader title="Sync jobs" description="Product syncs from vendor APIs: scheduled and manual. Click a job for its log." />
      <FilterBar>
        <SelectFilter
          label="Vendor"
          allLabel="All vendors"
          value={url.get("vendor")}
          onChange={(vendor) => url.set({ vendor })}
          options={(providers.data ?? []).map((p) => ({ value: p.id, label: p.name }))}
        />
        <SelectFilter
          label="Status"
          allLabel="All statuses"
          value={url.get("status")}
          onChange={(status) => url.set({ status })}
          options={["pending", "running", "succeeded", "failed"].map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))}
        />
      </FilterBar>
      <SyncJobsTable
        providerId={url.get("vendor")}
        status={url.get("status")}
        offset={url.getNumber("offset", 0)}
        limit={url.getLimit(20)}
        onOffset={(offset) => url.set({ offset }, { resetOffset: false })}
        onLimit={(limit) => url.set({ limit })}
        onOpen={(id) => url.set({ job: id }, { resetOffset: false })}
        providers={providers.data ?? []}
      />
      <SyncJobSheet jobId={job} onOpenChange={(o) => !o && url.set({ job: undefined }, { resetOffset: false })} />
    </div>
  );
}
