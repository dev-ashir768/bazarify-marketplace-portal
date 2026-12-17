"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { AlertTriangle, ChevronRight } from "lucide-react";
import type { DateRange } from "react-day-picker";

import {
  DateRangePicker,
  daysFromRange,
  useMounted,
  rangeFromDays,
} from "@/components/shared/date-range-picker";
import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { portalHref } from "@/config/routes";
import { useCan, useSession } from "@/features/auth/hooks/use-session";
import { formatCompact, formatDay, formatNumber, formatPercent, formatPrice } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { getOrdersAnalytics, getOverview } from "@/services/analytics.service";
import { getVendorPerformance } from "@/services/orders.service";

const ordersConfig = {
  order_value: { label: "Order value", color: "var(--brand)" },
  orders: { label: "Orders", color: "var(--brand)" },
} satisfies ChartConfig;

function OrdersChart({ days }: { days: number }) {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: queryKeys.analytics.orders(days),
    queryFn: () => getOrdersAnalytics(days),
  });
  const series = (data?.series ?? []).map((d) => ({ ...d, order_value: Number(d.order_value), label: formatDay(d.day) }));
  return (
    <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60 lg:col-span-2">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">Orders</CardTitle>
        <CardDescription>
          {data
            ? `${formatNumber(data.orders)} orders · ${formatPrice(data.order_value)} · average ${formatPrice(data.average_order_value)}`
            : "Order value per day (Pakistan time)"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {error ? (
          <QueryError error={error} onRetry={() => refetch()} />
        ) : isLoading ? (
          <Skeleton className="aspect-[16/6] w-full" />
        ) : (
          <ChartContainer config={ordersConfig} className="aspect-[16/6] w-full">
            <AreaChart data={series} margin={{ left: 4, right: 8, top: 8 }}>
              <defs>
                <linearGradient id="ordersFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-order_value)" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="var(--color-order_value)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={48}
                tickFormatter={(v: number) => formatCompact(v)}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value, name, item) => (
                      <span className="flex w-full justify-between gap-4">
                        <span className="text-ink-muted">{item.payload.orders} orders</span>
                        <span className="font-medium">{formatPrice(Number(value))}</span>
                      </span>
                    )}
                  />
                }
              />
              <Area dataKey="order_value" type="monotone" fill="url(#ordersFill)" stroke="var(--color-order_value)" strokeWidth={2} />
            </AreaChart>
          </ChartContainer>
        )}
        {data && data.by_status.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {data.by_status.map((s) => (
              <Link key={s.status} href={`${portalHref("/orders")}?status=${s.status}`}>
                <StatusBadge status={s.status} label={`${s.status.replace(/_/g, " ")} · ${s.orders}`} />
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Attention() {
  const { data, isLoading } = useQuery({ queryKey: queryKeys.analytics.overview(), queryFn: getOverview });
  const items = data
    ? [
        { label: "Orders needing action", n: data.orders_needing_action, href: `${portalHref("/orders")}?status=action_required` },
        { label: "Failed syncs (24 h)", n: data.failed_syncs_24h, href: `${portalHref("/providers/sync-jobs")}?status=failed` },
        { label: "Matches to review", n: data.pending_matches, href: `${portalHref("/catalog/matches")}?status=pending` },
        { label: "Reviews to moderate", n: data.pending_reviews, href: `${portalHref("/reviews")}?status=pending` },
        { label: "Reported reviews", n: data.open_reports, href: `${portalHref("/reviews")}?tab=reports` },
        { label: "Broken images", n: data.broken_images, href: `${portalHref("/catalog/images")}?quality=broken` },
      ]
    : [];
  return (
    <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">Needs attention</CardTitle>
        <CardDescription>Open work across the marketplace</CardDescription>
      </CardHeader>
      <CardContent className="space-y-1">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-9 w-full" />)
          : items.map((it) => (
              <Link
                key={it.label}
                href={it.href}
                className="flex items-center justify-between rounded-lg px-2 py-2 text-sm transition-colors hover:bg-surface"
              >
                <span className="flex items-center gap-2 text-ink">
                  {it.n > 0 && <AlertTriangle className="size-3.5 text-sale" />}
                  {it.label}
                </span>
                <span className="flex items-center gap-1">
                  <span className={it.n > 0 ? "font-semibold text-sale" : "text-ink-muted"}>{formatNumber(it.n)}</span>
                  <ChevronRight className="size-4 text-ink-muted" />
                </span>
              </Link>
            ))}
      </CardContent>
    </Card>
  );
}

const perfConfig = {
  delivered: { label: "Delivered", color: "var(--success)" },
  returned: { label: "Returned", color: "var(--rating)" },
  cancelled: { label: "Cancelled", color: "var(--sale)" },
} satisfies ChartConfig;

function VendorPerformanceCard({ days }: { days: number }) {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: queryKeys.orders.performance(days),
    queryFn: () => getVendorPerformance(days),
  });
  const top = (data?.vendors ?? []).slice(0, 6);
  return (
    <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60 lg:col-span-3">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">Vendors</CardTitle>
        <CardDescription>Busiest vendors in the period: how their orders ended</CardDescription>
      </CardHeader>
      <CardContent>
        {error ? (
          <QueryError error={error} onRetry={() => refetch()} />
        ) : isLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : top.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-muted">No vendor orders in this period yet.</p>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <ChartContainer config={perfConfig} className="aspect-[16/8] w-full">
              <BarChart data={top} layout="vertical" margin={{ left: 8, right: 8 }}>
                <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="provider_name" width={120} tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="delivered" stackId="a" fill="var(--color-delivered)" />
                <Bar dataKey="returned" stackId="a" fill="var(--color-returned)" />
                <Bar dataKey="cancelled" stackId="a" fill="var(--color-cancelled)" />
              </BarChart>
            </ChartContainer>
            <div className="divide-y divide-border text-sm">
              {top.map((v) => (
                <Link
                  key={v.provider_id}
                  href={`${portalHref("/providers")}/${v.provider_id}`}
                  className="block py-2 hover:text-brand"
                >
                  <span className="block truncate font-medium">{v.provider_name}</span>
                  <span className="flex flex-wrap gap-x-4 text-xs text-ink-muted tabular-nums">
                    <span>{formatNumber(v.vendor_orders)} orders</span>
                    <span>delivered {formatPercent(v.delivery_rate)}</span>
                    <span className={v.api_error_rate ? "text-sale" : ""}>API errors {formatPercent(v.api_error_rate)}</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function DashboardView() {
  const { data: me } = useSession();
  const canAnalytics = useCan("analytics:read");
  const canOrders = useCan("orders:read");
  const [picked, setRange] = useState<DateRange | undefined>(undefined);
  const mounted = useMounted(); // "today" differs between server and browser: default range only after mount
  const range = useMemo(() => picked ?? (mounted ? rangeFromDays(30, new Date()) : undefined), [picked, mounted]);
  const days = useMemo(() => daysFromRange(range, 90), [range]);
  const overview = useQuery({ queryKey: queryKeys.analytics.overview(), queryFn: getOverview, enabled: canAnalytics });
  const o = overview.data;
  const name = me?.full_name?.split(" ")[0];

  if (me && !canAnalytics) {
    return <PageHeader title={name ? `Welcome, ${name}` : "Welcome"} description="Use the menu to reach the sections your role can access." />;
  }
  return (
    <div className="space-y-6">
      <PageHeader
        title={name ? `Welcome, ${name}` : "Dashboard"}
        description="Live marketplace numbers"
        actions={<DateRangePicker value={range} onChange={setRange} maxDays={90} />}
      />
      {overview.error && <QueryError error={overview.error} onRetry={() => overview.refetch()} />}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard loading={!o} label="Orders (24 h)" value={formatNumber(o?.orders_24h)} hint={`${formatPrice(o?.order_value_24h)} order value`} href={`${portalHref("/orders")}?placed=24h`} />
        <StatCard
          loading={!o}
          label="Orders needing action"
          value={formatNumber(o?.orders_needing_action)}
          alert={!!o?.orders_needing_action}
          hint="A vendor couldn't take the order"
          href={`${portalHref("/orders")}?status=action_required`}
        />
        <StatCard loading={!o} label="Active vendors" value={formatNumber(o?.active_providers)} hint={`${formatNumber(o?.active_offers)} live offers`} href={`${portalHref("/providers")}?status=active`} />
        <StatCard loading={!o} label="Visitors (24 h)" value={formatNumber(o?.visitors_24h)} hint={`${formatNumber(o?.searches_24h)} searches · ${formatNumber(o?.active_products)} products`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <OrdersChart days={days} />
        <Attention />
        {canOrders && <VendorPerformanceCard days={days} />}
      </div>
    </div>
  );
}
