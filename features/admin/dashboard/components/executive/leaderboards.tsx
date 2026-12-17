"use client";

import Link from "next/link";
import { SearchX } from "lucide-react";

import { Thumb } from "@/components/shared/thumb";
import { portalHref } from "@/config/routes";
import { formatNumber, formatPercent, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Executive } from "@/services/analytics.service";

import { EmptyNote, Panel, num } from "./shared";

/** A ranked row: name on the left, value on the right, a thin bar underneath scaled to the leader. */
function BarRow({
  rank,
  label,
  sub,
  value,
  share,
  href,
  lead,
}: {
  rank: number;
  label: React.ReactNode;
  sub?: React.ReactNode;
  value: React.ReactNode;
  share: number;
  href?: string;
  lead?: React.ReactNode;
}) {
  const inner = (
    <div className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-surface">
      <span
        className={cn(
          "flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums",
          rank === 1 ? "bg-brand text-white" : "bg-surface text-ink-muted",
        )}
      >
        {rank}
      </span>
      {lead}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <span className="truncate text-sm font-medium text-ink">{label}</span>
          <span className="shrink-0 text-sm font-semibold text-ink tabular-nums">{value}</span>
        </div>
        <div className="mt-1.5 h-1.5 rounded-full bg-surface">
          <div
            className="h-full rounded-full bg-[linear-gradient(90deg,var(--brand),var(--brand-accent))]"
            style={{ width: `${Math.max(share * 100, 2)}%` }}
          />
        </div>
        {sub && <p className="mt-1 truncate text-xs text-ink-muted">{sub}</p>}
      </div>
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

const Skel = () => <div className="h-64 animate-pulse rounded-xl bg-surface" />;

export function TopCategories({ data }: { data?: Executive["categories"] }) {
  const byRevenue = (data ?? []).some((c) => num(c.revenue) > 0);
  const metric = (c: Executive["categories"][number]) => (byRevenue ? num(c.revenue) : c.views);
  const max = Math.max(1, ...(data ?? []).map(metric));
  return (
    <Panel title="Top categories" description={byRevenue ? "Revenue by main category" : "Most viewed main categories (no sales yet)"}>
      {!data ? (
        <Skel />
      ) : data.length === 0 ? (
        <EmptyNote>No category activity in this period yet.</EmptyNote>
      ) : (
        <div className="-mx-2">
          {data.map((c, i) => (
            <BarRow
              key={c.category}
              rank={i + 1}
              label={c.category}
              value={byRevenue ? formatPrice(c.revenue) : `${formatNumber(c.views)} views`}
              share={metric(c) / max}
              sub={byRevenue ? `${formatNumber(c.units)} sold · ${formatNumber(c.views)} views` : undefined}
            />
          ))}
        </div>
      )}
    </Panel>
  );
}

export function TopProducts({ data }: { data?: Executive["top_products"] }) {
  const byRevenue = (data ?? []).some((p) => num(p.revenue) > 0);
  const metric = (p: Executive["top_products"][number]) => (byRevenue ? num(p.revenue) : p.views);
  const max = Math.max(1, ...(data ?? []).map(metric));
  return (
    <Panel title="Best sellers" description={byRevenue ? "Products ranked by revenue" : "Most viewed products (no sales yet)"}>
      {!data ? (
        <Skel />
      ) : data.length === 0 ? (
        <EmptyNote>No product activity in this period yet.</EmptyNote>
      ) : (
        <div className="-mx-2">
          {data.map((p, i) => (
            <BarRow
              key={p.id}
              rank={i + 1}
              lead={<Thumb src={p.image_url} className="size-9 shrink-0" />}
              label={p.title}
              value={byRevenue ? formatPrice(p.revenue) : formatNumber(p.views)}
              share={metric(p) / max}
              sub={`${formatNumber(p.units)} sold · ${formatNumber(p.views)} views · ${formatNumber(p.carts)} carts`}
              href={`${portalHref("/catalog/products")}/${p.id}`}
            />
          ))}
        </div>
      )}
    </Panel>
  );
}

export function TopVendors({ data }: { data?: Executive["vendors"] }) {
  const max = Math.max(1, ...(data ?? []).map((v) => num(v.revenue)));
  const anySales = (data ?? []).some((v) => num(v.revenue) > 0);
  return (
    <Panel title="Vendors" description="Revenue and delivery record of active vendors">
      {!data ? (
        <Skel />
      ) : data.length === 0 ? (
        <EmptyNote>No active vendors.</EmptyNote>
      ) : (
        <div className="-mx-2">
          {data.map((v, i) => {
            const closed = v.delivered + v.cancelled;
            return (
              <BarRow
                key={v.provider_id}
                rank={i + 1}
                label={v.name}
                value={formatPrice(v.revenue)}
                share={anySales ? num(v.revenue) / max : 0}
                sub={
                  <>
                    {formatNumber(v.orders)} orders · {closed ? `${formatPercent(v.delivered / closed)} delivered` : "none closed yet"} ·{" "}
                    {formatNumber(v.live_offers)} live offers
                  </>
                }
                href={`${portalHref("/providers")}/${v.provider_id}`}
              />
            );
          })}
        </div>
      )}
    </Panel>
  );
}

export function TopCities({ data }: { data?: Executive["cities"] }) {
  const max = Math.max(1, ...(data ?? []).map((c) => num(c.revenue)));
  return (
    <Panel title="Top cities" description="Where orders are delivered">
      {!data ? (
        <Skel />
      ) : data.length === 0 ? (
        <EmptyNote>No orders in this period yet.</EmptyNote>
      ) : (
        <div className="-mx-2">
          {data.map((c, i) => (
            <BarRow
              key={c.city}
              rank={i + 1}
              label={c.city}
              value={formatPrice(c.revenue)}
              share={num(c.revenue) / max}
              sub={`${formatNumber(c.orders)} orders`}
            />
          ))}
        </div>
      )}
    </Panel>
  );
}

export function TopSearches({ data }: { data?: Executive["searches"] }) {
  const max = Math.max(1, ...(data?.top ?? []).map((s) => s.searches));
  return (
    <Panel
      title="What shoppers search for"
      description={
        data
          ? `${formatNumber(data.total)} searches · ${formatPercent(data.total ? data.zero_results / data.total : 0, 1)} found nothing`
          : "Top searches this period"
      }
    >
      {!data ? (
        <Skel />
      ) : data.top.length === 0 ? (
        <EmptyNote>No searches in this period yet.</EmptyNote>
      ) : (
        <div className="-mx-2">
          {data.top.map((s, i) => (
            <BarRow
              key={s.query}
              rank={i + 1}
              label={
                <span className="flex items-center gap-1.5">
                  {s.query}
                  {s.no_results && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-sale-soft px-1.5 py-0.5 text-[10px] font-medium text-sale">
                      <SearchX className="size-3" /> no results
                    </span>
                  )}
                </span>
              }
              value={formatNumber(s.searches)}
              share={s.searches / max}
            />
          ))}
        </div>
      )}
    </Panel>
  );
}
