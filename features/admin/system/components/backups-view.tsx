"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DatabaseBackup, Download, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { DataTable, type Column } from "@/components/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { FloatingSelect } from "@/components/shared/floating-select";
import { FloatingTime } from "@/components/shared/floating-time";
import { OutlinedInput } from "@/components/shared/outlined-field";
import { IconButton } from "@/components/shared/icon-button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import { useCan } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { formatDateTime, timeAgo } from "@/lib/format";
import { mediaSrc } from "@/lib/media";
import { queryKeys } from "@/lib/query-keys";
import { backupDownloadLink, deleteBackup, getBackupSettings, listBackups, updateBackupSettings, type BackupSettings, requestBackup, type Backup } from "@/services/system.service";

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((label, i) => ({ value: String(i + 1), label }));
const MONTH_DAYS = Array.from({ length: 28 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }));

/** "02:30" (server time, UTC) as the viewer's own clock, so nobody has to convert by hand. */
function localTime(utc: string) {
  const [h, m] = utc.split(":").map(Number);
  const d = new Date();
  d.setUTCHours(h, m, 0, 0);
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function ScheduleCard() {
  const qc = useQueryClient();
  const canManage = useCan("backups:manage");
  const { data, error, refetch } = useQuery({ queryKey: queryKeys.system.backupSettings(), queryFn: getBackupSettings });
  const [draft, setDraft] = useState<BackupSettings | null>(null);
  const form = draft ?? data;
  const save = useMutation({
    mutationFn: updateBackupSettings,
    onSuccess: (s) => {
      qc.setQueryData(queryKeys.system.backupSettings(), s);
      setDraft(null);
      toast.add({ title: "Backup schedule saved", description: "The backup service picks it up within ~30 seconds.", type: "success" });
    },
    onError: (e) => toast.add({ title: "Couldn't save", description: toApiError(e).fields[0]?.message ?? toApiError(e).display, type: "error" }),
  });
  if (error) return <QueryError error={error} onRetry={() => refetch()} />;
  if (!form) return <Skeleton className="mb-4 h-56 w-full rounded-lg" />;
  const set = (patch: Partial<BackupSettings>) => setDraft({ ...form, ...patch });
  const num = (k: keyof BackupSettings, label: string, hint: string, min: number, max: number) => (
    <OutlinedInput
      label={label}
      id={k}
      name={k}
      type="number"
      min={min}
      max={max}
      value={String(form[k])}
      onChange={(e) => set({ [k]: Number(e.target.value) })}
      hint={hint}
    />
  );
  return (
    <Card className="mb-4 rounded-lg shadow-none ring-1 ring-border">
      <CardHeader>
        <CardTitle className="text-base">Automatic backups</CardTitle>
        <CardDescription>
          A backup runs every day. The Weekly and Monthly copies are kept longer, so you can go back further. Times are server time (UTC).
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-4 md:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(form);
          }}
        >
          <fieldset disabled={!canManage} className="contents">
            <div className="flex flex-col gap-3">
              <p className="text-sm font-semibold">Daily</p>
              <FloatingTime
                label="Time (UTC)"
                name="daily_time"
                value={form.daily_time}
                onChange={(t) => set({ daily_time: t })}
                hint={`${localTime(form.daily_time)} your time`}
              />
              {num("keep_daily", "Keep the last", "daily backups (1–90)", 1, 90)}
            </div>
            <div className="flex flex-col gap-3">
              <p className="text-sm font-semibold">Weekly copy</p>
              <FloatingSelect
                label="Day of the week"
                name="weekly_day"
                options={WEEKDAYS}
                value={String(form.weekly_day)}
                onChange={(v) => v && set({ weekly_day: Number(v) })}
                isClearable={false}
                isSearchable={false}
                portalMenu
              />
              <p className="-mt-1.5 text-xs text-ink-muted">Copy of that day&apos;s backup</p>
              {num("keep_weekly", "Keep the last", "weekly copies (0 = don't make them)", 0, 52)}
            </div>
            <div className="flex flex-col gap-3">
              <p className="text-sm font-semibold">Monthly copy</p>
              <FloatingSelect
                label="Day of the month"
                name="monthly_day"
                options={MONTH_DAYS}
                value={String(form.monthly_day)}
                onChange={(v) => v && set({ monthly_day: Number(v) })}
                isClearable={false}
                isSearchable={false}
                portalMenu
              />
              <p className="-mt-1.5 text-xs text-ink-muted">Copy of that day&apos;s backup</p>
              {num("keep_monthly", "Keep the last", "monthly copies (0 = don't make them)", 0, 36)}
            </div>
            {canManage && (
              <div className="flex gap-2 md:col-span-3">
                <Button type="submit" disabled={save.isPending || !draft}>
                  {save.isPending ? "Saving…" : "Save schedule"}
                </Button>
                {draft && (
                  <Button type="button" variant="ghost" onClick={() => setDraft(null)}>
                    Discard changes
                  </Button>
                )}
              </div>
            )}
          </fieldset>
        </form>
      </CardContent>
    </Card>
  );
}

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
  const [toDelete, setToDelete] = useState<Backup | null>(null);
  const remove = useMutation({
    mutationFn: (b: Backup) => deleteBackup(b.name),
    onSuccess: () => {
      setToDelete(null);
      qc.invalidateQueries({ queryKey: queryKeys.system.backups() });
      toast.add({ title: "Backup deleted", description: "The backup service removes its files within ~30 seconds.", type: "success" });
    },
    onError: (e) => {
      setToDelete(null);
      toast.add({ title: "Couldn't delete", description: toApiError(e).display, type: "error" });
    },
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
        <span className="flex items-center justify-end gap-1.5">
          <Button size="sm" variant="outline" disabled={download.isPending} onClick={() => download.mutate(b)}>
            <Download className="size-3.5" /> Download zip
          </Button>
          <IconButton size="icon-sm" variant="ghost" className="text-sale hover:text-sale" label="Delete backup" onClick={() => setToDelete(b)}>
            <Trash2 className="size-4" />
          </IconButton>
        </span>
      ),
      size: 220,
    },
  ];
  return (
    <div>
      <PageHeader
        title="Backups"
        description="Database and uploaded files, kept on the server. Every download and delete is recorded in the audit log."
        actions={
          <Button onClick={() => now.mutate()} disabled={now.isPending || !!data?.pending_requests}>
            <DatabaseBackup className="size-4" /> {data?.pending_requests ? "Backup running…" : "Back up now"}
          </Button>
        }
      />
      <ScheduleCard />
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
      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this backup?</AlertDialogTitle>
            <AlertDialogDescription>
              <code className="text-xs">{toDelete?.name}</code> ({toDelete ? size(toDelete.size_bytes) : ""}) is removed from the server for good. This
              can&apos;t be undone. Automatic backups keep running.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={remove.isPending} onClick={() => toDelete && remove.mutate(toDelete)}>
              {remove.isPending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
