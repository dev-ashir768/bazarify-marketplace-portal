"use client";

import { formatNumber, formatPercent } from "@/lib/format";
import type { Executive } from "@/services/analytics.service";

import { EmptyNote, Panel } from "./shared";

/** Shoppers through each step, with the share kept from the step before (where the leaks are). */
export function Funnel({ data }: { data?: Executive["funnel"] }) {
  const top = data?.[0]?.value ?? 0;
  return (
    <Panel title="Shopper journey" description="People at each step this period, and how many moved on">
      {!data ? (
        <div className="h-56 animate-pulse rounded-xl bg-surface" />
      ) : top === 0 ? (
        <EmptyNote>No shopper activity in this period yet.</EmptyNote>
      ) : (
        <ol className="space-y-3">
          {data.map((step, i) => {
            const share = top ? step.value / top : 0;
            const kept = i > 0 && data[i - 1].value ? step.value / data[i - 1].value : null;
            return (
              <li key={step.key} className="group">
                <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-ink">{step.label}</span>
                  <span className="flex items-baseline gap-2 tabular-nums">
                    <span className="font-semibold text-ink">{formatNumber(step.value)}</span>
                    {kept != null && <span className="w-14 text-right text-xs text-ink-muted">{formatPercent(kept, 1)}</span>}
                  </span>
                </div>
                <div className="h-7 overflow-hidden rounded-lg bg-surface">
                  <div
                    className="h-full rounded-lg transition-[width] duration-700 ease-out group-hover:brightness-110"
                    style={{
                      width: `${Math.max(share * 100, step.value ? 1.5 : 0)}%`,
                      background: `color-mix(in oklab, var(--brand) ${100 - i * 14}%, var(--brand-accent))`,
                    }}
                    title={`${step.label}: ${formatNumber(step.value)} (${formatPercent(share, 1)} of visitors)`}
                  />
                </div>
              </li>
            );
          })}
          <li className="pt-1 text-xs text-ink-muted">Right column: share kept from the step above.</li>
        </ol>
      )}
    </Panel>
  );
}
