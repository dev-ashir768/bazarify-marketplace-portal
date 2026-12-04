"use client";

import { useState } from "react";
import Link from "next/link";
import { RotateCw, ScrollText } from "lucide-react";

import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { portalHref } from "@/config/routes";
import { useCan } from "@/features/auth/hooks/use-session";
import { formatDateTime, formatPrice, humanize } from "@/lib/format";
import {
  cancelVendorOrder,
  retryVendorOrder,
  setVendorOrderState,
  type VendorPart,
} from "@/services/orders.service";

import { useVendorOrderAction } from "../hooks/use-vendor-order-actions";
import { ApiLogsSheet } from "./api-logs-sheet";
import { CancelDialog, StateDialog } from "./vendor-part-dialogs";

const TERMINAL = new Set(["delivered", "cancelled", "returned"]);

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-1 text-sm">
      <span className="text-ink-muted">{label}</span>
      <span className="text-right text-ink">{children}</span>
    </div>
  );
}

export function VendorPartCard({ orderId, part }: { orderId: string; part: VendorPart }) {
  const canManage = useCan("orders:manage");
  const [dialog, setDialog] = useState<"cancel" | "state" | "logs" | null>(null);
  const retry = useVendorOrderAction(orderId, () => retryVendorOrder(part.id), "Sent to the vendor again");
  const cancel = useVendorOrderAction(orderId, (v: Parameters<typeof cancelVendorOrder>[1]) => cancelVendorOrder(part.id, v), "Vendor order cancelled");
  const setState = useVendorOrderAction(orderId, (v: Parameters<typeof setVendorOrderState>[1]) => setVendorOrderState(part.id, v), "Status updated");
  const closed = TERMINAL.has(part.state);

  return (
    <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 pb-2">
        <div className="space-y-1">
          <CardTitle className="flex flex-wrap items-center gap-2 text-base">
            <Link href={`${portalHref("/providers")}/${part.provider_id}`} className="hover:text-brand">
              {part.vendor_name}
            </Link>
            <StatusBadge status={part.state} />
          </CardTitle>
          <p className="text-xs text-ink-muted">
            {part.number}
            {part.external_order_id && ` · vendor ref ${part.external_order_id}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setDialog("logs")}>
            <ScrollText className="size-3.5" /> API log
          </Button>
          {canManage && part.state === "failed" && (
            <Button size="sm" onClick={() => retry.mutate(undefined)} disabled={retry.isPending}>
              <RotateCw className="size-3.5" /> Retry
            </Button>
          )}
          {canManage && !closed && part.state !== "pending_submission" && (
            <Button size="sm" variant="outline" onClick={() => setDialog("state")}>
              Update status
            </Button>
          )}
          {canManage && !closed && part.state !== "shipped" && (
            <Button size="sm" variant="destructive" onClick={() => setDialog("cancel")}>
              Cancel
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="divide-y divide-border">
          {part.items.map((item, i) => (
            <div key={i} className="flex items-center gap-3 py-2">
              {item.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element -- served by our media endpoint
                <img src={item.image_url} alt="" className="size-12 shrink-0 rounded-md bg-surface object-cover" />
              ) : (
                <div className="size-12 shrink-0 rounded-md bg-surface" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">{item.title}</p>
                {Object.keys(item.options ?? {}).length > 0 && (
                  <p className="text-xs text-ink-muted">
                    {Object.entries(item.options as Record<string, string>).map(([k, v]) => `${k}: ${v}`).join(" · ")}
                  </p>
                )}
              </div>
              <p className="shrink-0 text-sm tabular-nums text-ink-muted">
                {item.quantity} × {formatPrice(item.unit_price)}
              </p>
            </div>
          ))}
          {part.last_error && <p className="pt-3 text-xs text-sale">Last error: {part.last_error}</p>}
        </div>
        <div className="rounded-xl bg-surface p-3">
          <Row label="Items">{formatPrice(part.items_total)}</Row>
          <Row label="Delivery">{formatPrice(part.delivery_fee)}</Row>
          <Row label="Cash to collect">
            <span className="font-semibold">{formatPrice(part.cod_amount)}</span>
          </Row>
          <Row label="Payment">{humanize(part.payment_status)}</Row>
          {part.vendor_status && <Row label="Vendor says">{part.vendor_status}</Row>}
          {part.tracking_number && <Row label="Tracking">{part.tracking_number}</Row>}
          {part.cancel_reason && (
            <Row label="Reason">
              {humanize(part.cancel_reason)}
              {part.cancel_note && <span className="block text-xs text-ink-muted">{part.cancel_note}</span>}
            </Row>
          )}
          <Row label="Sent">{formatDateTime(part.submitted_at)}</Row>
          {part.confirmed_at && <Row label="Confirmed">{formatDateTime(part.confirmed_at)}</Row>}
          {part.shipped_at && <Row label="Shipped">{formatDateTime(part.shipped_at)}</Row>}
          {part.closed_at && <Row label="Closed">{formatDateTime(part.closed_at)}</Row>}
          {part.submit_attempts > 1 && <Row label="Send attempts">{part.submit_attempts}</Row>}
        </div>
      </CardContent>
      <ApiLogsSheet vendorOrderId={part.id} title={part.vendor_name} open={dialog === "logs"} onOpenChange={(o) => setDialog(o ? "logs" : null)} />
      {dialog === "cancel" && (
        <CancelDialog
          part={part}
          open
          busy={cancel.isPending}
          onOpenChange={(o) => !o && setDialog(null)}
          onConfirm={(v) => cancel.mutate(v, { onSuccess: () => setDialog(null) })}
        />
      )}
      {dialog === "state" && (
        <StateDialog
          part={part}
          open
          busy={setState.isPending}
          onOpenChange={(o) => !o && setDialog(null)}
          onConfirm={(v) => setState.mutate(v, { onSuccess: () => setDialog(null) })}
        />
      )}
    </Card>
  );
}
