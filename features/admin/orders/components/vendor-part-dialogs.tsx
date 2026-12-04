"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { humanize } from "@/lib/format";
import type { CancelReason, VendorOrderState, VendorPart } from "@/services/orders.service";

export const CANCEL_REASONS: CancelReason[] = [
  "fake_order",
  "customer_unreachable",
  "customer_refused",
  "customer_request",
  "out_of_stock",
  "address_issue",
  "vendor_issue",
  "other",
];
const MANUAL_STATES: VendorOrderState[] = ["submitted", "confirmed", "shipped", "delivered", "returned", "cancelled"];
const selectClass = "h-9 w-full rounded-lg border border-border bg-background px-3 text-sm";

export function CancelDialog({
  part,
  open,
  onOpenChange,
  onConfirm,
  busy,
}: {
  part: VendorPart;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onConfirm: (v: { reason: CancelReason; note?: string }) => void;
  busy: boolean;
}) {
  const [reason, setReason] = useState<CancelReason>("customer_request");
  const [note, setNote] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Cancel {part.vendor_name}&apos;s part</DialogTitle>
          <DialogDescription>
            {part.external_order_id ? "We'll ask the vendor's API to cancel it too." : "It was never sent to the vendor."} The customer is
            emailed if the whole order ends up cancelled.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <Label htmlFor="cancel-reason">Reason</Label>
          <select id="cancel-reason" className={selectClass} value={reason} onChange={(e) => setReason(e.target.value as CancelReason)}>
            {CANCEL_REASONS.map((r) => (
              <option key={r} value={r}>
                {humanize(r)}
              </option>
            ))}
          </select>
          <Label htmlFor="cancel-note">Note (optional)</Label>
          <Textarea id="cancel-note" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Keep it</Button>
          <Button variant="destructive" disabled={busy} onClick={() => onConfirm({ reason, note: note.trim() || undefined })}>
            Cancel vendor order
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function StateDialog({
  part,
  open,
  onOpenChange,
  onConfirm,
  busy,
}: {
  part: VendorPart;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onConfirm: (v: { state: VendorOrderState; tracking_number?: string; note?: string; cancel_reason?: CancelReason }) => void;
  busy: boolean;
}) {
  const [state, setState] = useState<VendorOrderState>(part.state === "shipped" ? "delivered" : "shipped");
  const [tracking, setTracking] = useState(part.tracking_number ?? "");
  const [note, setNote] = useState("");
  const [reason, setReason] = useState<CancelReason>("customer_refused");
  const closing = state === "cancelled" || state === "returned";
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Update status manually</DialogTitle>
          <DialogDescription>For vendors whose API doesn&apos;t report status. Recorded in the history with your name.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <Label htmlFor="state">New status</Label>
          <select id="state" className={selectClass} value={state} onChange={(e) => setState(e.target.value as VendorOrderState)}>
            {MANUAL_STATES.map((s) => (
              <option key={s} value={s}>
                {humanize(s)}
              </option>
            ))}
          </select>
          {closing && (
            <>
              <Label htmlFor="state-reason">Reason</Label>
              <select id="state-reason" className={selectClass} value={reason} onChange={(e) => setReason(e.target.value as CancelReason)}>
                {CANCEL_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {humanize(r)}
                  </option>
                ))}
              </select>
            </>
          )}
          <Label htmlFor="tracking">Tracking number</Label>
          <Input id="tracking" maxLength={120} value={tracking} onChange={(e) => setTracking(e.target.value)} />
          <Label htmlFor="state-note">Note</Label>
          <Textarea id="state-note" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          <Button
            disabled={busy}
            onClick={() =>
              onConfirm({
                state,
                tracking_number: tracking.trim() || undefined,
                note: note.trim() || undefined,
                cancel_reason: closing ? reason : undefined,
              })
            }
          >
            Save status
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
