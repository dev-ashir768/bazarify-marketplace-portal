"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { formatNumber } from "@/lib/format";
import { IconButton } from "@/components/shared/icon-button";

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
        <IconButton size="icon-sm" variant="outline" label="Previous page" disabled={page <= 1} onClick={() => onOffset(Math.max(0, offset - limit))}>
          <ChevronLeft className="size-4" />
        </IconButton>
        <IconButton size="icon-sm" variant="outline" label="Next page" disabled={page >= pages} onClick={() => onOffset(offset + limit)}>
          <ChevronRight className="size-4" />
        </IconButton>
      </div>
    </div>
  );
}
