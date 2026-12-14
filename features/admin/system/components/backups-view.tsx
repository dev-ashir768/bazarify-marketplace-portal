"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DatabaseBackup, Download } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { DataTable, type Column } from "@/components/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { toApiError } from "@/lib/api-error";
import { formatDateTime, timeAgo } from "@/lib/format";
import { mediaSrc } from "@/lib/media";
import { queryKeys } from "@/lib/query-keys";
import { backupDownloadLink, listBackups, requestBackup, type Backup } from "@/services/system.service";

function size(bytes: number) {
  return bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(2)} GB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}

export function BackupsView() {
  const qc = useQueryClient();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: queryKeys.system.backups(),
    queryFn: listBackups,
    refetchInterval: (q) => (q.state.data?.pending_requests ? 10_000 : false), // watch for the new backup
  });
  const now = useMutation({
    mutationFn: requestBackup,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.system.backups() });
      toast.add({
        title: "Backup requested",
        description:
          "On the server the backup service picks this up within ~30s. Locally (`make infra`) that service isn't running — the request clears after 2 minutes if nothing appears.",
        type: "success",
      });
    },
    onError: (e) => toast.add({ title: "Couldn't request", description: toApiError(e).display, type: "error" }),
  });
  const download = useMutation({
    mutationFn: (b: Backup) => backupDownloadLink(b.name),
    onSuccess: (link) => {
      // One-time link (10 minutes); a plain navigation downloads the zip.
      window.location.href = mediaSrc(link.url) ?? link.url;
    },
    onError: (e) => toast.add({ title: "Couldn't create link", description: toApiError(e).display, type: "error" }),
  });
  const columns: Column<Backup>[] = [
    { key: "name", header: "Backup", cell: (b) => <code className="text-xs">{b.name}</code> },
    { key: "kind", header: "Type", cell: (b) => <StatusBadge tone={b.kind === "manual" ? "info" : "neutral"} label={b.kind} /> },
    { key: "when", header: "Created", cell: (b) => `${formatDateTime(b.created_at)} (${timeAgo(b.created_at)})` },
    { key: "size", header: "Size", align: "right", cell: (b) => size(b.size_bytes) },
    {
      key: "dl",
      header: "",
      align: "right",
      cell: (b) => (
        <Button size="sm" variant="outline" disabled={download.isPending} onClick={() => download.mutate(b)}>
          <Download className="size-3.5" /> Download zip
        </Button>
      ),
    },
  ];
  return (
    <div>
      <PageHeader
        title="Backups"
        description="Database and uploaded files, kept on the server (daily, weekly, monthly). Every download is recorded in the audit log."
        actions={
          <Button onClick={() => now.mutate()} disabled={now.isPending || !!data?.pending_requests}>
            <DatabaseBackup className="size-4" /> {data?.pending_requests ? "Backup running…" : "Back up now"}
          </Button>
        }
      />
      {error ? (
        <QueryError error={error} onRetry={() => refetch()} />
      ) : (
        <DataTable
          persistKey="backups"
          columns={columns}
          data={data?.backups}
          getRowId={(b) => b.name}
          emptyMessage="No backups yet. Production runs them daily via the Docker `backup` service. Local `make infra` does not start that service, so “Back up now” will not create a file here."
          isLoading={isLoading}
        />
      )}
    </div>
  );
}
