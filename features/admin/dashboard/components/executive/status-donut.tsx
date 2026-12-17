"use client";

import Link from "next/link";
import { Cell, Pie, PieChart } from "recharts";

import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { portalHref } from "@/config/routes";
import { formatNumber, formatPercent, formatPrice, humanize } from "@/lib/format";
import type { Executive } from "@/services/analytics.service";

import { EmptyNote, Panel, STATUS_COLORS, STATUS_ORDER, num } from "./shared";

/** Where this period's orders stand now. Each slice is named in the list beside it. */
export function StatusDonut({ data }: { data?: Executive["status_mix"] }) {
  const rows = [...(data ?? [])]
    .sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status))
    .map((r) => ({ ...r, value: num(r.value), fill: STATUS_COLORS[r.status] ?? "#9a8ad1" }));
  const total = rows.reduce((a, r) => a + r.orders, 0);
  const config = Object.fromEntries(rows.map((r) => [r.status, { label: humanize(r.status), color: r.fill }])) satisfies ChartConfig;
  return (
    <Panel title="Order status" description="Where this period's orders stand right now">
      {!data ? (
        <div className="h-56 animate-pulse rounded-xl bg-surface" />
      ) : total === 0 ? (
        <EmptyNote>No orders in this period yet.</EmptyNote>
      ) : (
        <div className="grid items-center gap-4 sm:grid-cols-[180px_1fr]">
          <div className="relative mx-auto size-[180px]">
            <ChartContainer config={config} className="size-full">
              <PieChart>
                <ChartTooltip
                  content={({ active, payload }) => {
                    const p = payload?.[0]?.payload as (typeof rows)[number] | undefined;
                    if (!active || !p) return null;
                    return (
                      <div className="rounded-lg bg-white px-3 py-2 text-xs shadow-lg ring-1 ring-border">
                        <p className="font-medium">{humanize(p.status)}</p>
                        <p className="text-ink-muted tabular-nums">
                          {formatNumber(p.orders)} orders · {formatPrice(p.value)}
                        </p>
                      </div>
                    );
                  }}
                />
                <Pie
                  data={rows}
                  dataKey="orders"
                  nameKey="status"
                  innerRadius={60}
                  outerRadius={86}
                  paddingAngle={rows.length > 1 ? 2 : 0}
                  cornerRadius={4}
                  stroke="var(--card)"
                  strokeWidth={2}
                >
                  {rows.map((r) => (
                    <Cell key={r.status} fill={r.fill} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-price text-2xl font-semibold tabular-nums">{formatNumber(total)}</span>
              <span className="text-[11px] text-ink-muted">orders</span>
            </div>
          </div>
          <ul className="space-y-1.5 text-sm">
            {rows.map((r) => (
              <li key={r.status}>
                <Link
                  href={`${portalHref("/orders")}?status=${r.status}`}
                  className="flex items-center justify-between gap-3 rounded-lg px-2 py-1 hover:bg-surface"
                >
                  <span className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full" style={{ background: r.fill }} />
                    {humanize(r.status)}
                  </span>
                  <span className="tabular-nums text-ink-muted">
                    <span className="font-medium text-ink">{formatNumber(r.orders)}</span> · {formatPercent(r.orders / total)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}
