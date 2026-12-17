"use client";

import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * Order-status colors, validated as a categorical set (light surface, CVD-safe in this order).
 * Every use also shows the status name, so color never carries meaning alone.
 */
export const STATUS_COLORS: Record<string, string> = {
  processing: "#6a3bb5",
  shipped: "#b04ae8",
  partially_shipped: "#b04ae8",
  partially_delivered: "#b04ae8",
  placed: "#9a8ad1",
  delivered: "#0f9f74",
  action_required: "#d97706",
  cancelled: "#e11e49",
};
export const STATUS_ORDER = Object.keys(STATUS_COLORS);

export const num = (v: number | string | null | undefined) => Number(v ?? 0);

/** Change vs the previous period. `better` says which direction is good news. */
export function Delta({
  value,
  previous,
  better = "up",
  className,
}: {
  value: number;
  previous: number;
  better?: "up" | "down";
  className?: string;
}) {
  if (!previous && !value) return <span className={cn("text-xs text-ink-muted", className)}>no data yet</span>;
  if (!previous) return <Pill tone="good" className={className}>New</Pill>;
  const pct = ((value - previous) / previous) * 100;
  if (Math.abs(pct) < 0.5) {
    return (
      <Pill tone="flat" className={className}>
        <Minus className="size-3" /> 0%
      </Pill>
    );
  }
  const up = pct > 0;
  const good = up === (better === "up");
  return (
    <Pill tone={good ? "good" : "bad"} className={className}>
      {up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
      {Math.abs(pct) >= 1000 ? "999+" : Math.abs(pct).toFixed(Math.abs(pct) < 10 ? 1 : 0)}%
    </Pill>
  );
}

function Pill({ tone, children, className }: { tone: "good" | "bad" | "flat"; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
        tone === "good" && "bg-success-soft text-success",
        tone === "bad" && "bg-sale-soft text-sale",
        tone === "flat" && "bg-surface text-ink-muted",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Card shell shared by every panel: title, one-line description, optional action on the right. */
export function Panel({
  title,
  description,
  action,
  className,
  children,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className={cn("gap-4 rounded-2xl border-0 p-5 shadow-sm ring-1 ring-border/60", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
          {description && <p className="mt-0.5 text-xs text-ink-muted">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}

export function EmptyNote({ children }: { children: React.ReactNode }) {
  return <p className="flex min-h-32 items-center justify-center text-center text-sm text-ink-muted">{children}</p>;
}
