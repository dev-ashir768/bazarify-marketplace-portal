import { cn } from "@/lib/utils";
import { humanize } from "@/lib/format";

export type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const toneClass: Record<Tone, string> = {
  neutral: "bg-surface text-ink-muted ring-border",
  info: "bg-sidebar-accent text-brand ring-brand/20",
  success: "bg-success-soft text-success ring-success/20",
  warning: "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-950 dark:text-amber-300",
  danger: "bg-sale-soft text-sale ring-sale/20",
};

/** Status -> tone for every status the API uses (orders, vendor orders, sync jobs, payments...). */
const statusTone: Record<string, Tone> = {
  placed: "info",
  processing: "info",
  pending_submission: "neutral",
  submitted: "info",
  confirmed: "info",
  partially_shipped: "warning",
  shipped: "info",
  partially_delivered: "warning",
  delivered: "success",
  cancelled: "neutral",
  returned: "warning",
  failed: "danger",
  action_required: "danger",
  pending: "neutral",
  running: "info",
  succeeded: "success",
  rejected: "danger",
  insufficient_data: "neutral",
  cod_pending: "neutral",
  cod_collected: "success",
  not_collected: "neutral",
  active: "success",
  inactive: "neutral",
  hidden: "warning",
  merged: "neutral",
  closed: "neutral",
  approved: "success",
  low_resolution: "warning",
  blurry: "warning",
  invalid: "danger",
  inaccessible: "danger",
  processing_failed: "danger",
  done: "success",
  in_stock: "success",
  out_of_stock: "neutral",
  unknown: "neutral",
  discontinued: "neutral",
  open: "warning",
  upheld: "danger",
  dismissed: "neutral",
};

export function StatusBadge({
  status,
  tone,
  label,
  className,
}: {
  status?: string | null;
  tone?: Tone;
  label?: React.ReactNode;
  className?: string;
}) {
  const t = tone ?? (status ? statusTone[status] : undefined) ?? "neutral";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        toneClass[t],
        className,
      )}
    >
      {label ?? humanize(status)}
    </span>
  );
}
