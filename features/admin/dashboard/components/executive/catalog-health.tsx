"use client";

import Link from "next/link";

import { portalHref } from "@/config/routes";
import { formatNumber, formatPercent } from "@/lib/format";
import type { Executive } from "@/services/analytics.service";

import { Panel, num } from "./shared";

/** A ring that fills to `ratio`; the number in the middle is the reading, the ring is decoration. */
function Ring({ ratio, label, detail, href }: { ratio: number; label: string; detail: string; href?: string }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  const tone = ratio >= 0.9 ? "var(--success)" : ratio >= 0.7 ? "#d97706" : "var(--sale)";
  const body = (
    <div className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-surface">
      <svg viewBox="0 0 72 72" className="size-[72px] shrink-0 -rotate-90" aria-hidden>
        <circle cx="36" cy="36" r={r} fill="none" stroke="var(--surface)" strokeWidth="7" />
        <circle
          cx="36"
          cy="36"
          r={r}
          fill="none"
          stroke={tone}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${Math.max(0, Math.min(1, ratio)) * c} ${c}`}
          className="transition-[stroke-dasharray] duration-700"
        />
      </svg>
      <div className="min-w-0">
        <p className="font-price text-xl font-semibold tabular-nums">{formatPercent(ratio)}</p>
        <p className="text-sm text-ink">{label}</p>
        <p className="text-xs text-ink-muted">{detail}</p>
      </div>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export function CatalogHealth({ data }: { data?: Executive["catalog"] }) {
  const live = data?.live_products ?? 0;
  return (
    <Panel title="Catalog health" description="What shoppers can actually buy right now">
      {!data ? (
        <div className="h-56 animate-pulse rounded-xl bg-surface" />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-1 sm:grid-cols-2">
            <Ring
              ratio={live ? data.in_stock / live : 0}
              label="In stock"
              detail={`${formatNumber(data.in_stock)} of ${formatNumber(live)} products`}
              href={portalHref("/catalog/products")}
            />
            <Ring
              ratio={live ? (live - data.uncategorized) / live : 0}
              label="Categorized"
              detail={`${formatNumber(data.uncategorized)} still uncategorized`}
              href={`${portalHref("/catalog/products")}?category=none`}
            />
          </div>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Fact label="Live products" value={formatNumber(live)} />
            <Fact label="Live stores" value={formatNumber(data.live_stores)} />
            <Fact label="Live offers" value={formatNumber(data.live_offers)} />
            <Fact
              label="Avg. rating"
              value={data.avg_rating != null ? `${num(data.avg_rating).toFixed(1)} ★` : "—"}
              hint={`${formatNumber(data.reviews)} reviews`}
            />
          </dl>
          {data.broken_images > 0 && (
            <Link
              href={`${portalHref("/catalog/images")}?quality=broken`}
              className="flex items-center justify-between rounded-xl bg-sale-soft px-3 py-2 text-sm text-sale hover:brightness-95"
            >
              <span>{formatNumber(data.broken_images)} product images are broken</span>
              <span className="font-medium">Fix →</span>
            </Link>
          )}
        </div>
      )}
    </Panel>
  );
}

function Fact({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl bg-surface px-3 py-2">
      <dt className="text-[11px] text-ink-muted">{label}</dt>
      <dd className="font-price text-base font-semibold tabular-nums">{value}</dd>
      {hint && <dd className="text-[11px] text-ink-muted">{hint}</dd>}
    </div>
  );
}
