"use client";

import Link from "next/link";
import { Area, AreaChart, CartesianGrid, Line, XAxis, YAxis } from "recharts";

import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCompact, formatDay, formatNumber, formatPercent, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Executive, Kpi } from "@/services/analytics.service";

import { Delta, num } from "./shared";

type Daily = Executive["daily"];

const heroConfig = {
  gmv: { label: "Revenue", color: "#ffffff" },
  gmv_prev: { label: "Previous period", color: "rgba(255,255,255,0.55)" },
} satisfies ChartConfig;

/** Revenue (GMV) headline: the number the CEO opens the dashboard for, with this period vs the last. */
export function RevenueHero({ data, periodLabel }: { data?: Executive; periodLabel: string }) {
  const series = (data?.daily ?? []).map((d) => ({ day: d.day, gmv: num(d.gmv), gmv_prev: num(d.gmv_prev), orders: d.orders }));
  const k = data?.kpis;
  return (
    <section
      aria-label="Revenue"
      className="relative overflow-hidden rounded-3xl bg-[radial-gradient(120%_140%_at_0%_0%,#7b3fe4_0%,#532093_45%,#250b47_100%)] p-6 text-white shadow-lg shadow-brand/20 lg:col-span-2"
    >
      {/* soft glow, purely decorative */}
      <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-[#a70cf2]/30 blur-3xl" />
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-white/75">Revenue · {periodLabel}</p>
          {k ? (
            <p className="mt-1 font-price text-4xl font-semibold tracking-tight md:text-5xl">{formatPrice(k.gmv.value)}</p>
          ) : (
            <Skeleton className="mt-2 h-12 w-56 bg-white/15" />
          )}
          {k && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-white/80">
              <Delta value={k.gmv.value} previous={k.gmv.previous} className="bg-white/15 text-white" />
              <span>vs {formatPrice(k.gmv.previous)} the period before</span>
            </div>
          )}
        </div>
        {k && (
          <dl className="grid grid-cols-3 gap-6 text-right">
            <HeroStat label="Orders" value={formatNumber(k.orders.value)} />
            <HeroStat label="Avg. order" value={formatPrice(k.aov.value)} />
            <HeroStat label="Customers" value={formatNumber(k.customers.value)} />
          </dl>
        )}
      </div>
      <div className="relative mt-4">
        {!data ? (
          <Skeleton className="h-52 w-full bg-white/10" />
        ) : (
          <ChartContainer config={heroConfig} className="h-52 w-full [&_.recharts-cartesian-axis-tick_text]:fill-white/60">
            <AreaChart data={series} margin={{ left: 0, right: 4, top: 8, bottom: 0 }}>
              <defs>
                <linearGradient id="heroFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.12)" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} minTickGap={32} tickFormatter={formatDay} />
              <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v: number) => formatCompact(v)} />
              <ChartTooltip
                cursor={{ stroke: "rgba(255,255,255,0.5)", strokeWidth: 1 }}
                content={({ active, payload }) => {
                  const p = payload?.[0]?.payload as (typeof series)[number] | undefined;
                  if (!active || !p) return null;
                  return (
                    <div className="min-w-44 rounded-xl bg-white px-3 py-2 text-xs text-ink shadow-xl">
                      <p className="mb-1 font-medium">{formatDay(p.day)}</p>
                      <p className="flex justify-between gap-4">
                        <span className="text-ink-muted">Revenue</span>
                        <span className="font-semibold tabular-nums">{formatPrice(p.gmv)}</span>
                      </p>
                      <p className="flex justify-between gap-4">
                        <span className="text-ink-muted">Orders</span>
                        <span className="tabular-nums">{formatNumber(p.orders)}</span>
                      </p>
                      <p className="flex justify-between gap-4">
                        <span className="text-ink-muted">Same day, previous period</span>
                        <span className="tabular-nums">{formatPrice(p.gmv_prev)}</span>
                      </p>
                    </div>
                  );
                }}
              />
              <Line dataKey="gmv_prev" type="monotone" stroke="var(--color-gmv_prev)" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
              <Area
                dataKey="gmv"
                type="monotone"
                stroke="var(--color-gmv)"
                strokeWidth={2}
                fill="url(#heroFill)"
                activeDot={{ r: 5, fill: "#fff", stroke: "#532093", strokeWidth: 2 }}
              />
            </AreaChart>
          </ChartContainer>
        )}
        <div className="mt-2 flex items-center gap-4 text-xs text-white/70">
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded bg-white" /> This period
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0 w-4 border-t border-dashed border-white/70" /> Previous period
          </span>
        </div>
      </div>
    </section>
  );
}

function HeroStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-white/65">{label}</dt>
      <dd className="font-price text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

const sparkConfig = { v: { label: "Value", color: "var(--brand)" } } satisfies ChartConfig;

/** A KPI with its change and a sparkline of the period, so the trend reads before the number. */
export function KpiTile({
  label,
  kpi,
  format,
  better = "up",
  spark,
  sparkFormat,
  hint,
  href,
}: {
  label: string;
  kpi?: Kpi;
  format: (v: number) => string;
  better?: "up" | "down";
  spark?: { day: string; v: number }[];
  sparkFormat?: (v: number) => string;
  hint?: string;
  href?: string;
}) {
  const body = (
    <div
      className={cn(
        "group flex h-full flex-col justify-between gap-3 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border/60 transition",
        href && "hover:-translate-y-0.5 hover:shadow-md hover:ring-brand/30",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium tracking-wide text-ink-muted uppercase">{label}</p>
        {kpi && <Delta value={kpi.value} previous={kpi.previous} better={better} />}
      </div>
      {kpi ? (
        <p className="font-price text-2xl font-semibold tracking-tight text-ink tabular-nums">{format(kpi.value)}</p>
      ) : (
        <Skeleton className="h-8 w-24" />
      )}
      {spark ? (
        <ChartContainer config={sparkConfig} className="h-10 w-full">
          <AreaChart data={spark} margin={{ left: 0, right: 0, top: 2, bottom: 0 }}>
            <defs>
              <linearGradient id={`spark-${label.replace(/\W/g, "")}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--brand)" stopOpacity={0.25} />
                <stop offset="100%" stopColor="var(--brand)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <ChartTooltip
              cursor={false}
              content={({ active, payload }) => {
                const p = payload?.[0]?.payload as { day: string; v: number } | undefined;
                if (!active || !p) return null;
                return (
                  <div className="rounded-lg bg-ink px-2 py-1 text-[11px] text-white shadow">
                    {formatDay(p.day)} · {(sparkFormat ?? format)(p.v)}
                  </div>
                );
              }}
            />
            <Area
              dataKey="v"
              type="monotone"
              stroke="var(--brand)"
              strokeWidth={1.75}
              fill={`url(#spark-${label.replace(/\W/g, "")})`}
              dot={false}
              activeDot={{ r: 3 }}
            />
          </AreaChart>
        </ChartContainer>
      ) : (
        hint && <p className="text-xs text-ink-muted">{hint}</p>
      )}
      {spark && hint && <p className="-mt-1 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
  return href ? (
    <Link href={href} className="block h-full">
      {body}
    </Link>
  ) : (
    body
  );
}

export const fmt = {
  money: (v: number) => formatPrice(v),
  count: (v: number) => formatNumber(v),
  pct: (v: number) => formatPercent(v, 1),
};

export function sparkOf(daily: Daily | undefined, pick: (d: Daily[number]) => number) {
  return daily?.map((d) => ({ day: d.day, v: pick(d) }));
}
