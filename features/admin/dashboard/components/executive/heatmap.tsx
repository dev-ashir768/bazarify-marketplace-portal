"use client";

import { useState } from "react";

import { formatNumber } from "@/lib/format";
import type { Executive } from "@/services/analytics.service";

import { EmptyNote, Panel } from "./shared";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const hourLabel = (h: number) => (h === 0 ? "12a" : h < 12 ? `${h}a` : h === 12 ? "12p" : `${h - 12}p`);

/** When shoppers are on the site (Pakistan time): one hue, darker = busier. */
export function ActivityHeatmap({ data }: { data?: Executive["activity"] }) {
  const [hover, setHover] = useState<{ d: number; h: number; n: number } | null>(null);
  const grid = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
  for (const a of data ?? []) grid[a.weekday][a.hour] = a.events;
  const max = Math.max(1, ...grid.flat());
  const total = grid.flat().reduce((a, b) => a + b, 0);
  let peak = { d: 0, h: 0, n: 0 };
  grid.forEach((row, d) => row.forEach((n, h) => n > peak.n && (peak = { d, h, n })));

  return (
    <Panel
      title="When shoppers are active"
      description="Product views, clicks and carts by day and hour (Pakistan time)"
      action={
        total > 0 && (
          <span className="rounded-full bg-surface px-2.5 py-1 text-xs text-ink-muted">
            Busiest: <span className="font-medium text-ink">{DAYS[peak.d]} {hourLabel(peak.h)}</span>
          </span>
        )
      }
    >
      {!data ? (
        <div className="h-56 animate-pulse rounded-xl bg-surface" />
      ) : total === 0 ? (
        <EmptyNote>No shopper activity in this period yet.</EmptyNote>
      ) : (
        <div className="space-y-2">
          <div className="overflow-x-auto">
            <div className="grid min-w-[560px] grid-cols-[32px_repeat(24,minmax(0,1fr))] gap-[3px]">
              {grid.map((row, d) => (
                <Row key={d} label={DAYS[d]}>
                  {row.map((n, h) => (
                    <button
                      key={h}
                      type="button"
                      aria-label={`${DAYS[d]} ${hourLabel(h)}: ${n} events`}
                      onMouseEnter={() => setHover({ d, h, n })}
                      onFocus={() => setHover({ d, h, n })}
                      onMouseLeave={() => setHover(null)}
                      className="aspect-square rounded-[4px] ring-brand transition hover:ring-2 focus-visible:ring-2 focus-visible:outline-none"
                      style={{
                        background: n
                          ? `color-mix(in oklab, var(--brand) ${Math.round(12 + (n / max) * 88)}%, var(--surface))`
                          : "var(--surface)",
                      }}
                    />
                  ))}
                </Row>
              ))}
              <span />
              {Array.from({ length: 24 }, (_, h) => (
                <span key={h} className="text-center text-[10px] text-ink-muted">
                  {h % 3 === 0 ? hourLabel(h) : ""}
                </span>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 text-xs text-ink-muted">
            <span aria-live="polite" className="tabular-nums">
              {hover ? (
                <>
                  <span className="font-medium text-ink">
                    {DAYS[hover.d]} {hourLabel(hover.h)}
                  </span>{" "}
                  · {formatNumber(hover.n)} events
                </>
              ) : (
                "Hover a cell for the count"
              )}
            </span>
            <span className="flex items-center gap-1.5">
              Quiet
              {[12, 34, 56, 78, 100].map((p) => (
                <span
                  key={p}
                  className="size-3 rounded-[3px]"
                  style={{ background: `color-mix(in oklab, var(--brand) ${p}%, var(--surface))` }}
                />
              ))}
              Busy
            </span>
          </div>
        </div>
      )}
    </Panel>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <span className="self-center text-[11px] text-ink-muted">{label}</span>
      {children}
    </>
  );
}
