"use client";

import { RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toApiError } from "@/lib/api-error";

/** Inline error for a failed query: message, reference id and a retry button. */
export function QueryError({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const e = toApiError(error);
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-sale/30 bg-sale-soft px-4 py-3 text-sm text-sale sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-medium">{e.status === 403 ? "You don't have access to this." : e.message}</p>
        {e.requestId && <p className="text-xs opacity-80">Ref: {e.requestId}</p>}
      </div>
      {onRetry && e.status !== 403 && (
        <Button size="sm" variant="outline" onClick={onRetry} className="shrink-0">
          <RotateCw className="size-3.5" /> Retry
        </Button>
      )}
    </div>
  );
}
