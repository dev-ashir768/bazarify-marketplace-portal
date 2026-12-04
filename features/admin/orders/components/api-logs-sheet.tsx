"use client";

import { useQuery } from "@tanstack/react-query";

import { QueryError } from "@/components/shared/query-error";
import { StatusBadge } from "@/components/shared/status-badge";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { getVendorApiLogs } from "@/services/orders.service";

function Json({ value }: { value: unknown }) {
  if (value == null) return null;
  return (
    <pre className="max-h-64 overflow-auto rounded-md bg-surface p-2 text-[11px] leading-relaxed text-ink">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

/** Every call made to the vendor's order API for one vendor order (personal data masked). */
export function ApiLogsSheet({
  vendorOrderId,
  title,
  open,
  onOpenChange,
}: {
  vendorOrderId: string;
  title: string;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: queryKeys.orders.apiLogs(vendorOrderId),
    queryFn: () => getVendorApiLogs(vendorOrderId),
    enabled: open,
  });
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Vendor API log · {title}</SheetTitle>
          <SheetDescription>What we sent and what the vendor answered. Customer details are masked.</SheetDescription>
        </SheetHeader>
        <div className="space-y-3 px-4 pb-6">
          {error && <QueryError error={error} onRetry={() => refetch()} />}
          {isLoading && Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
          {data?.length === 0 && <p className="text-sm text-ink-muted">No calls yet: the order hasn&apos;t been sent.</p>}
          {data?.map((log) => (
            <details key={log.id} className="rounded-lg border border-border p-3" open={!log.success}>
              <summary className="flex cursor-pointer items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-2">
                  <span className="font-medium">{log.operation}</span>
                  <StatusBadge tone={log.success ? "success" : "danger"} label={log.success ? "ok" : "error"} />
                  <span className="text-xs text-ink-muted">{log.duration_ms} ms</span>
                </span>
                <span className="text-xs text-ink-muted">{formatDateTime(log.created_at)}</span>
              </summary>
              <div className="mt-2 space-y-2">
                {log.error && <p className="text-xs text-sale">{log.error}</p>}
                {log.request && (
                  <>
                    <p className="text-xs font-medium text-ink-muted">Request</p>
                    <Json value={log.request} />
                  </>
                )}
                {log.response && (
                  <>
                    <p className="text-xs font-medium text-ink-muted">Response</p>
                    <Json value={log.response} />
                  </>
                )}
              </div>
            </details>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
