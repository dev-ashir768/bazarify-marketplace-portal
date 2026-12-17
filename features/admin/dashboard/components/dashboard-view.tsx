"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, ChevronRight, RefreshCw } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { Segmented } from "@/components/shared/segmented";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { portalHref } from "@/config/routes";
import { useCan, useSession } from "@/features/auth/hooks/use-session";
import { useUrlState } from "@/hooks/use-url-state";
import { formatNumber, timeAgo } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { getExecutive, getOverview } from "@/services/analytics.service";

import { CatalogHealth } from "./executive/catalog-health";
import { ActivityHeatmap } from "./executive/heatmap";
import { fmt, KpiTile, RevenueHero, sparkOf } from "./executive/kpis";
import { Funnel } from "./executive/funnel";
import { TopCategories, TopCities, TopProducts, TopSearches, TopVendors } from "./executive/leaderboards";
import { num } from "./executive/shared";
import { StatusDonut } from "./executive/status-donut";

const PERIODS = [
  { value: 7, label: "7D", long: "last 7 days" },
  { value: 30, label: "30D", long: "last 30 days" },
  { value: 90, label: "90D", long: "last 90 days" },
  { value: 365, label: "12M", long: "last 12 months" },
] as const;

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
    <Card className="h-full rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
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

/**
 * CEO dashboard: revenue first, then the KPIs that explain it (each vs the previous period), then
 * where it comes from (journey, categories, products, vendors, cities) and what needs fixing.
 */
export function DashboardView() {
  const { data: me } = useSession();
  const canAnalytics = useCan("analytics:read");
  const url = useUrlState();
  const picked = url.getNumber("period", 30);
  const period = PERIODS.find((p) => p.value === picked) ?? PERIODS[1];
  const ex = useQuery({
    queryKey: queryKeys.analytics.executive(period.value),
    queryFn: () => getExecutive(period.value),
    enabled: canAnalytics,
    refetchInterval: 5 * 60_000, // a wall-screen dashboard stays current
  });
  const d = ex.data;
  const k = d?.kpis;
  const name = me?.full_name?.split(" ")[0];
  if (me && !canAnalytics) {
    return <PageHeader title={name ? `Welcome, ${name}` : "Welcome"} description="Use the menu to reach the sections your role can access." />;
  }
  return (
    <div className="space-y-5">
      <PageHeader
        title={name ? `Welcome back, ${name}` : "Dashboard"}
        description={
          <span className="inline-flex items-center gap-2">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-success" />
            </span>
            Live marketplace performance · {period.long} vs the {period.long.replace("last ", "")} before
            {ex.dataUpdatedAt > 0 && <span className="text-ink-muted/70">· updated {timeAgo(new Date(ex.dataUpdatedAt).toISOString())}</span>}
          </span>
        }
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Refresh"
              onClick={() => ex.refetch()}
              className="flex size-8 items-center justify-center rounded-lg text-ink-muted ring-1 ring-border hover:text-ink"
            >
              <RefreshCw className={ex.isFetching ? "size-4 animate-spin" : "size-4"} />
            </button>
            <Segmented
              label="Period"
              value={period.value as number}
              onChange={(v) => url.set({ period: v === 30 ? undefined : v })}
              options={PERIODS.map((p) => ({ value: p.value as number, label: p.label }))}
            />
          </div>
        }
      />
      {ex.error && <QueryError error={ex.error} onRetry={() => ex.refetch()} />}

      <div className="grid gap-4 lg:grid-cols-3">
        <RevenueHero data={d} periodLabel={period.long} />
        <Attention />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile
          label="Orders"
          kpi={k?.orders}
          format={fmt.count}
          spark={sparkOf(d?.daily, (x) => x.orders)}
          href={`${portalHref("/orders")}?placed=${period.value <= 7 ? "7d" : "30d"}`}
        />
        <KpiTile label="Visitors" kpi={k?.visitors} format={fmt.count} spark={sparkOf(d?.daily, (x) => x.visitors)} />
        <KpiTile
          label="Conversion"
          kpi={k?.conversion}
          format={fmt.pct}
          spark={sparkOf(d?.daily, (x) => (x.visitors ? x.orders / x.visitors : 0))}
          hint="Orders per visitor"
        />
        <KpiTile
          label="Avg. order value"
          kpi={k?.aov}
          format={fmt.money}
          spark={sparkOf(d?.daily, (x) => (x.orders ? num(x.gmv) / x.orders : 0))}
        />
        <KpiTile label="Customers" kpi={k?.customers} format={fmt.count} hint="Distinct buyers this period" />
        <KpiTile label="New sign-ups" kpi={k?.signups} format={fmt.count} hint="Shopper accounts created" href={portalHref("/customers")} />
        <KpiTile label="Delivered" kpi={k?.delivered} format={fmt.count} hint="Orders that reached the customer" href={`${portalHref("/orders")}?status=delivered`} />
        <KpiTile
          label="Cancellation rate"
          kpi={k?.cancel_rate}
          format={fmt.pct}
          better="down"
          hint="Lower is better"
          href={`${portalHref("/orders")}?status=cancelled`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Funnel data={d?.funnel} />
        <StatusDonut data={d?.status_mix} />
      </div>

      <ActivityHeatmap data={d?.activity} />

      <div className="grid gap-4 lg:grid-cols-2">
        <TopProducts data={d?.top_products} />
        <TopCategories data={d?.categories} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <TopVendors data={d?.vendors} />
        <TopCities data={d?.cities} />
        <TopSearches data={d?.searches} />
      </div>

      <CatalogHealth data={d?.catalog} />
    </div>
  );
}
