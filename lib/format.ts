import { formatDistanceToNowStrict } from "date-fns";

const pkr = new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 0 });
const num = new Intl.NumberFormat("en-PK");
const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const dateTime = new Intl.DateTimeFormat("en-PK", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Karachi",
});
const dateOnly = new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", timeZone: "Asia/Karachi" });

/** PKR amount (API sends decimals as strings). */
export function formatPrice(amount: number | string | null | undefined) {
  if (amount == null || amount === "") return "—";
  return pkr.format(Number(amount));
}

export function formatNumber(n: number | string | null | undefined) {
  return n == null ? "—" : num.format(Number(n));
}

export function formatPercent(ratio: number | null | undefined, digits = 0) {
  return ratio == null ? "—" : `${(ratio * 100).toFixed(digits)}%`;
}

export function formatDateTime(iso: string | null | undefined) {
  return iso ? dateTime.format(new Date(iso)) : "—";
}

export function formatDay(iso: string | null | undefined) {
  return iso ? dateOnly.format(new Date(iso)) : "—";
}

export function timeAgo(iso: string | null | undefined) {
  return iso ? `${formatDistanceToNowStrict(new Date(iso))} ago` : "never";
}

/** "partially_shipped" -> "Partially shipped" */
export function humanize(value: string | null | undefined) {
  if (!value) return "—";
  const s = value.replace(/_/g, " ");
  return s[0].toUpperCase() + s.slice(1);
}

/** 1.2K, 3.4M — for chart axes. */
export function formatCompact(n: number) {
  return compact.format(n);
}
