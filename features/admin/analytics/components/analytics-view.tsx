"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";

import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { Segmented } from "@/components/shared/segmented";
import { DataTable } from "@/components/data-table";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { portalHref } from "@/config/routes";
import { useUrlState } from "@/hooks/use-url-state";
import { formatCompact, formatDay, formatNumber, humanize, timeAgo } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import {
  getEngagement,
  getImageAnalytics,
  getProductAnalytics,
  getRankingAnalytics,
  getSearchAnalytics,
  getSyncHealth,
} from "@/services/analytics.service";

const TABS = [
  { value: "traffic", label: "Traffic" },
  { value: "products", label: "Products" },
  { value: "search", label: "Search" },
  { value: "catalog", label: "Catalog health" },
];
const DAYS = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
];
const card = "rounded-2xl border-0 shadow-sm ring-1 ring-border/60";

const engagementConfig = {
  views: { label: "Views", color: "var(--brand)" },
  clicks: { label: "Clicks", color: "var(--chart-2)" },
  carts: { label: "Add to cart", color: "var(--success)" },
  visitors: { label: "Visitors", color: "var(--chart-4)" },
} satisfies ChartConfig;

function Traffic({ days }: { days: number }) {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: queryKeys.analytics.engagement(days), queryFn: () => getEngagement(days) });
  const rows = (data ?? []).map((d) => ({ ...d, label: formatDay(d.day) }));
  const sum = (k: "views" | "clicks" | "carts" | "wishlists" | "purchases") => rows.reduce((a, r) => a + Number(r[k]), 0);
  if (error) return <QueryError error={error} onRetry={() => refetch()} />;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard loading={isLoading} label="Product views" value={formatNumber(sum("views"))} />
        <StatCard loading={isLoading} label="Clicks" value={formatNumber(sum("clicks"))} />
        <StatCard loading={isLoading} label="Add to cart" value={formatNumber(sum("carts"))} hint={`${formatNumber(sum("wishlists"))} wishlisted`} />
        <StatCard loading={isLoading} label="Purchases" value={formatNumber(sum("purchases"))} />
      </div>
      <Card className={card}>
        <CardHeader>
          <CardTitle className="text-base">Daily engagement</CardTitle>
          <CardDescription>From the website&apos;s tracking events (daily rollups).</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="aspect-[16/6] w-full" />
          ) : (
            <ChartContainer config={engagementConfig} className="aspect-[16/6] w-full">
              <LineChart data={rows} margin={{ left: 4, right: 8, top: 8 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={24} />
                <YAxis tickLine={false} axisLine={false} width={40} tickFormatter={(v: number) => formatCompact(v)} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                {Object.keys(engagementConfig).map((k) => (
                  <Line key={k} dataKey={k} type="monotone" stroke={`var(--color-${k})`} strokeWidth={2} dot={false} />
                ))}
              </LineChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function TopList({ title, rows, valueLabel }: { title: string; rows: { id: string; title: string; value?: number }[] | undefined; valueLabel: string }) {
  return (
    <Card className={card}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="divide-y divide-border">
        {!rows && <Skeleton className="h-32 w-full" />}
        {rows?.length === 0 && <p className="py-4 text-sm text-ink-muted">No data in this period.</p>}
        {rows?.map((r, i) => (
          <Link key={r.id} href={`${portalHref("/catalog/products")}/${r.id}`} className="flex items-center justify-between gap-3 py-2 text-sm hover:text-brand">
            <span className="flex min-w-0 gap-2">
              <span className="w-5 shrink-0 text-ink-muted">{i + 1}</span>
              <span className="truncate">{r.title}</span>
            </span>
            <span className="shrink-0 text-ink-muted tabular-nums">
              {formatNumber(r.value)} {valueLabel}
            </span>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}

function Products({ days }: { days: number }) {
  const { data, error, refetch } = useQuery({ queryKey: queryKeys.analytics.products(days), queryFn: () => getProductAnalytics(days) });
  if (error) return <QueryError error={error} onRetry={() => refetch()} />;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <TopList title="Most viewed" rows={data?.most_viewed} valueLabel="views" />
        <TopList title="Most added to cart" rows={data?.most_added_to_cart} valueLabel="carts" />
        <TopList title="Most wishlisted" rows={data?.most_wishlisted} valueLabel="wishlists" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className={card}>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Best view → cart</CardTitle>
            <CardDescription>Products with 20+ views</CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              persistKey="analytics"
              compact
              columns={[
                { key: "t", header: "Product", cell: (r) => <span className="line-clamp-1">{r.title}</span> },
                { key: "v", header: "Views", align: "right", cell: (r) => formatNumber(r.views) },
                { key: "c", header: "Carts", align: "right", cell: (r) => formatNumber(r.carts) },
                { key: "p", header: "Rate", align: "right", cell: (r) => `${r.conversion_pct}%` },
              ]}
              data={data?.best_view_to_cart}
              getRowId={(r) => r.id}
              rowHref={(r) => `${portalHref("/catalog/products")}/${r.id}`}
              emptyMessage="Not enough views yet."
              isLoading={!data}
            />
          </CardContent>
        </Card>
        <Card className={card}>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Popular categories</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              persistKey="analytics-2"
              compact
              columns={[
                { key: "c", header: "Category", cell: (r) => humanize(r.category) },
                { key: "v", header: "Views", align: "right", cell: (r) => formatNumber(r.views) },
                { key: "k", header: "Carts", align: "right", cell: (r) => formatNumber(r.carts) },
              ]}
              data={data?.popular_categories}
              getRowId={(r) => r.category}
              emptyMessage="No data in this period."
              isLoading={!data}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Search({ days }: { days: number }) {
  const { data, error, refetch } = useQuery({ queryKey: queryKeys.analytics.search(days), queryFn: () => getSearchAnalytics(days) });
  if (error) return <QueryError error={error} onRetry={() => refetch()} />;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard loading={!data} label="Searches" value={formatNumber(data?.searches)} />
        <StatCard loading={!data} label="Searches with a click" value={`${data?.click_through_pct ?? 0}%`} hint="click-through rate" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className={card}>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Top searches</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              persistKey="analytics-3"
              compact
              columns={[
                { key: "q", header: "Query", cell: (r) => r.query },
                { key: "n", header: "Searches", align: "right", cell: (r) => formatNumber(r.searches) },
                { key: "a", header: "Avg results", align: "right", cell: (r) => r.avg_results },
              ]}
              data={data?.top_queries}
              getRowId={(r) => r.query}
              emptyMessage="No searches in this period."
              isLoading={!data}
            />
          </CardContent>
        </Card>
        <Card className={card}>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Searches with no results</CardTitle>
            <CardDescription>Missing products or wording to fix (synonyms, categories).</CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              persistKey="analytics-4"
              compact
              columns={[
                { key: "q", header: "Query", cell: (r) => r.query },
                { key: "n", header: "Searches", align: "right", cell: (r) => formatNumber(r.searches) },
              ]}
              data={data?.zero_result_queries}
              getRowId={(r) => r.query}
              emptyMessage="None. Every search found something."
              isLoading={!data}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

const scoreConfig = { products: { label: "Products", color: "var(--brand)" } } satisfies ChartConfig;

function CatalogHealth({ days }: { days: number }) {
  const ranking = useQuery({ queryKey: queryKeys.analytics.ranking(), queryFn: getRankingAnalytics });
  const images = useQuery({ queryKey: queryKeys.analytics.images(), queryFn: getImageAnalytics });
  const sync = useQuery({ queryKey: queryKeys.analytics.sync(days), queryFn: () => getSyncHealth(days) });
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className={card}>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Ranking score distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {ranking.error && <QueryError error={ranking.error} />}
            {!ranking.data ? (
              <Skeleton className="aspect-[16/8] w-full" />
            ) : (
              <ChartContainer config={scoreConfig} className="aspect-[16/8] w-full">
                <BarChart data={ranking.data.score_distribution.map((b) => ({ ...b, label: `${b.from_score}` }))}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} width={40} tickFormatter={(v: number) => formatCompact(v)} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="products" fill="var(--color-products)" radius={4} />
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>
        <Card className={card}>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Images</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {!images.data && <Skeleton className="h-32 w-full" />}
            {images.data?.by_quality.map((q) => (
              <Link
                key={q.quality_status}
                href={`${portalHref("/catalog/images")}?quality=${q.quality_status}`}
                className="flex items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-surface"
              >
                <StatusBadge status={q.quality_status} />
                <span className="tabular-nums">{formatNumber(q.images)}</span>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
      <Card className={card}>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Vendor syncs</CardTitle>
          <CardDescription>Success rate and speed per vendor in the period</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            persistKey="analytics-5"
            compact
            columns={[
              { key: "n", header: "Vendor", cell: (r) => r.name },
              { key: "j", header: "Jobs", align: "right", cell: (r) => formatNumber(r.jobs) },
              { key: "s", header: "Success", align: "right", cell: (r) => (r.success_rate_pct == null ? "—" : `${r.success_rate_pct}%`) },
              { key: "d", header: "Avg time", align: "right", cell: (r) => (r.avg_duration_s == null ? "—" : `${r.avg_duration_s}s`) },
              { key: "l", header: "Last full sync", cell: (r) => <span className="text-ink-muted">{timeAgo(r.last_full_sync_at)}</span> },
              { key: "e", header: "Last error", cell: (r) => <span className="line-clamp-1 text-xs text-sale">{r.last_error ?? ""}</span> },
            ]}
            data={sync.data}
            getRowId={(r) => r.provider_id}
            rowHref={(r) => `${portalHref("/providers")}/${r.provider_id}`}
            emptyMessage="No vendors."
            isLoading={sync.isLoading}
          />
        </CardContent>
      </Card>
    </div>
  );
}

export function AnalyticsView() {
  const url = useUrlState();
  const tab = url.get("tab") ?? "traffic";
  const days = url.getNumber("days", 30);
  return (
    <div className="space-y-4">
      <PageHeader
        className="mb-2"
        title="Analytics"
        description="How shoppers use the marketplace, and the health of the catalog."
        actions={<Segmented label="Period" value={days} options={DAYS} onChange={(d) => url.set({ days: d })} />}
      />
      <Segmented label="Section" value={tab} options={TABS} onChange={(t) => url.set({ tab: t })} />
      {tab === "traffic" && <Traffic days={days} />}
      {tab === "products" && <Products days={days} />}
      {tab === "search" && <Search days={days} />}
      {tab === "catalog" && <CatalogHealth days={days} />}
    </div>
  );
}
