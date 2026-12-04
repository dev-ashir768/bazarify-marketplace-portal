"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/format";

export function Pager({
  total,
  limit,
  offset,
  onOffset,
}: {
  total: number | undefined;
  limit: number;
  offset: number;
  onOffset: (offset: number) => void;
}) {
  if (!total) return null;
  const page = Math.floor(offset / limit) + 1;
  const pages = Math.max(1, Math.ceil(total / limit));
  return (
    <div className="mt-3 flex items-center justify-between gap-3 text-xs text-ink-muted">
      <p>
        {formatNumber(offset + 1)}–{formatNumber(Math.min(offset + limit, total))} of {formatNumber(total)}
      </p>
      <div className="flex items-center gap-2">
        <span>
          Page {page} of {pages}
        </span>
        <Button size="icon-sm" variant="outline" aria-label="Previous page" disabled={page <= 1} onClick={() => onOffset(Math.max(0, offset - limit))}>
          <ChevronLeft className="size-4" />
        </Button>
        <Button size="icon-sm" variant="outline" aria-label="Next page" disabled={page >= pages} onClick={() => onOffset(offset + limit)}>
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
