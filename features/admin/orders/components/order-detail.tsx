"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ShieldAlert } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { portalHref } from "@/config/routes";
import { formatDateTime, formatNumber, formatPercent, formatPrice, humanize } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { getOrder, type CustomerHistory } from "@/services/orders.service";

import { VendorPartCard } from "./vendor-part-card";

const FLAG_TEXT: Record<string, string> = {
  flagged_fake_by_vendor: "A vendor flagged an order from this phone as fake",
  often_refuses_delivery: "Often refuses delivery",
  often_unreachable: "Often unreachable on confirmation calls",
  low_delivery_rate: "Low delivery rate",
  many_accounts_same_phone: "Several accounts use this phone",
};

function Line({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-1 text-sm">
      <span className="text-ink-muted">{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}

function CustomerHistoryBlock({ h }: { h: CustomerHistory }) {
  return (
    <div className="mt-3 border-t border-border pt-3">
      <p className="mb-1 text-xs font-semibold tracking-wide text-ink-muted uppercase">This phone&apos;s history</p>
      <Line label="Orders" value={formatNumber(h.orders)} />
      <Line label="Delivered / cancelled / returned" value={`${h.delivered} / ${h.cancelled} / ${h.returned}`} />
      <Line label="Delivery rate" value={formatPercent(h.delivery_rate)} />
      {Object.keys(h.cancel_reasons).length > 0 && (
        <Line label="Reasons" value={Object.entries(h.cancel_reasons).map(([r, n]) => `${humanize(r)} ×${n}`).join(", ")} />
      )}
      {h.flags.length > 0 && (
        <ul className="mt-2 space-y-1">
          {h.flags.map((f) => (
            <li key={f} className="flex items-start gap-2 rounded-md bg-sale-soft px-2 py-1.5 text-xs text-sale">
              <ShieldAlert className="mt-px size-3.5 shrink-0" /> {FLAG_TEXT[f] ?? humanize(f)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function OrderDetail({ id }: { id: string }) {
  const { data: order, isLoading, error, refetch } = useQuery({
    queryKey: queryKeys.orders.detail(id),
    queryFn: () => getOrder(id),
  });

  const back = (
    <Link href={portalHref("/orders")} className="mb-3 inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ink">
      <ArrowLeft className="size-4" /> Orders
    </Link>
  );
  if (error) return <div>{back}<QueryError error={error} onRetry={() => refetch()} /></div>;
  if (isLoading || !order) {
    return (
      <div className="space-y-4">
        {back}
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  const history = order.customer_history as unknown as CustomerHistory;

  return (
    <div>
      {back}
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {order.number} <StatusBadge status={order.status} />
          </span>
        }
        description={`Placed ${formatDateTime(order.created_at)} · cash on delivery · ${order.parts.length} vendor${order.parts.length > 1 ? "s" : ""}`}
      />
      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {order.admin_parts.map((p) => (
            <VendorPartCard key={p.id} orderId={order.id} part={p} />
          ))}
        </div>
        <div className="space-y-4">
          <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
            <CardHeader className="pb-1">
              <CardTitle className="text-base">Customer</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-medium">{order.customer_name}</p>
              <p className="text-sm">{order.customer_phone}</p>
              {order.customer_email && <p className="text-sm text-ink-muted">{order.customer_email}</p>}
              <p className="mt-2 text-sm text-ink-muted">
                {order.address_line}
                {order.area && `, ${order.area}`}, {order.city}
              </p>
              <p className="mt-2 text-xs text-ink-muted">{order.user_id ? "Signed-in customer" : "Guest checkout"}</p>
              {history && <CustomerHistoryBlock h={history} />}
            </CardContent>
          </Card>
          <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
            <CardHeader className="pb-1">
              <CardTitle className="text-base">Totals</CardTitle>
            </CardHeader>
            <CardContent>
              <Line label="Items" value={formatPrice(order.items_total)} />
              <Line label="Delivery" value={formatPrice(order.delivery_total)} />
              <Line label="Total (COD)" value={<span className="font-semibold">{formatPrice(order.grand_total)}</span>} />
            </CardContent>
          </Card>
          <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
            <CardHeader className="pb-1">
              <CardTitle className="text-base">History</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="relative space-y-3 border-l border-border pl-4">
                {[...order.history].reverse().map((e, i) => (
                  <li key={i} className="text-sm">
                    <span className="absolute -left-[5px] mt-1.5 size-2.5 rounded-full bg-brand/60" />
                    <p className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={e.to_state} />
                      <span className="text-xs text-ink-muted">by {e.source}</span>
                    </p>
                    {e.note && <p className="mt-0.5 text-xs text-ink-muted">{e.note}</p>}
                    <p className="text-xs text-ink-muted">{formatDateTime(e.created_at)}</p>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
