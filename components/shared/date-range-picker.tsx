"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  addDays,
  format,
  differenceInCalendarDays,
  startOfMonth,
  startOfWeek,
  subDays,
  startOfDay,
} from "date-fns";
import { CalendarIcon } from "lucide-react";
import type { DateRange } from "react-day-picker";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type DateRangePreset = {
  id: string;
  label: string;
  getRange: (today: Date) => DateRange;
};

const DEFAULT_DAYS = 30;

export function rangeFromDays(days: number, end: Date): DateRange {
  const to = startOfDay(end);
  return { from: subDays(to, Math.max(1, days) - 1), to };
}

export function daysFromRange(range: DateRange | undefined, maxDays = 90): number {
  if (!range?.from || !range?.to) return DEFAULT_DAYS;
  const span = differenceInCalendarDays(range.to, range.from) + 1;
  return Math.min(maxDays, Math.max(1, span));
}

function spanDays(range: DateRange): number {
  if (!range.from || !range.to) return 0;
  return differenceInCalendarDays(range.to, range.from) + 1;
}

function rangesEqual(a: DateRange | undefined, b: DateRange | undefined): boolean {
  if (!a?.from || !a?.to || !b?.from || !b?.to) return false;
  return (
    startOfDay(a.from).getTime() === startOfDay(b.from).getTime() &&
    startOfDay(a.to).getTime() === startOfDay(b.to).getTime()
  );
}

/** Presets stay within the analytics API cap (≤90 days). Filtered by `maxDays` at render. */
const PRESETS: DateRangePreset[] = [
  { id: "today", label: "Today", getRange: (today) => ({ from: today, to: today }) },
  {
    id: "yesterday",
    label: "Yesterday",
    getRange: (today) => {
      const day = subDays(today, 1);
      return { from: day, to: day };
    },
  },
  { id: "last-7", label: "Last 7 days", getRange: (today) => rangeFromDays(7, today) },
  { id: "last-14", label: "Last 14 days", getRange: (today) => rangeFromDays(14, today) },
  { id: "last-30", label: "Last 30 days", getRange: (today) => rangeFromDays(30, today) },
  {
    id: "this-week",
    label: "This week",
    getRange: (today) => ({ from: startOfWeek(today, { weekStartsOn: 1 }), to: today }),
  },
  {
    id: "this-month",
    label: "This month",
    getRange: (today) => ({ from: startOfMonth(today), to: today }),
  },
  { id: "last-90", label: "Last 90 days", getRange: (today) => rangeFromDays(90, today) },
];

function clampRange(next: DateRange, maxDays: number): DateRange {
  const { from } = next;
  let { to } = next;
  if (!from) return next;
  if (to && differenceInCalendarDays(to, from) + 1 > maxDays) {
    to = addDays(from, maxDays - 1);
  }
  return { from, to };
}

type DateRangePickerProps = {
  value: DateRange | undefined;
  onChange: (range: DateRange) => void;
  /** Inclusive max span (analytics orders API allows 90). */
  maxDays?: number;
  className?: string;
  align?: "start" | "center" | "end";
};

export function DateRangePicker({
  value,
  onChange,
  maxDays = 90,
  className,
  align = "end",
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [today, setToday] = useState<Date | null>(null);
  const [draft, setDraft] = useState<DateRange | undefined>(value);

  function handleOpenChange(next: boolean) {
    if (next) {
      const end = startOfDay(new Date());
      setToday(end);
      setDraft(value?.from ? value : rangeFromDays(DEFAULT_DAYS, end));
    }
    setOpen(next);
  }

  const visiblePresets = useMemo(() => {
    if (!today) return [];
    return PRESETS.filter((p) => spanDays(p.getRange(today)) <= maxDays);
  }, [today, maxDays]);

  const label =
    value?.from && value?.to
      ? value.from.getTime() === value.to.getTime()
        ? format(value.from, "dd MMM yyyy")
        : `${format(value.from, "dd MMM yyyy")} – ${format(value.to, "dd MMM yyyy")}`
      : value?.from
        ? format(value.from, "dd MMM yyyy")
        : "Pick a date range";

  const canApply = !!(draft?.from && draft?.to);

  function applyPreset(preset: DateRangePreset) {
    if (!today) return;
    setDraft(clampRange(preset.getRange(today), maxDays));
  }

  function handleSelect(next: DateRange | undefined) {
    if (!next?.from) {
      setDraft(undefined);
      return;
    }
    setDraft(clampRange(next, maxDays));
  }

  function handleApply() {
    if (!draft?.from || !draft?.to) return;
    onChange(clampRange(draft, maxDays));
    setOpen(false);
  }

  function handleCancel() {
    if (!today) {
      setOpen(false);
      return;
    }
    const reset = rangeFromDays(DEFAULT_DAYS, today);
    setDraft(reset);
    onChange(reset);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            className={cn(
              "h-9 min-w-60 justify-start gap-2 rounded-md border-border bg-background px-3 text-sm font-normal text-ink",
              !value?.from && "text-ink-muted",
              className,
            )}
          />
        }
      >
        <CalendarIcon className="size-4 text-ink-muted" />
        <span className="truncate">{label}</span>
      </PopoverTrigger>
      <PopoverContent align={align} className="w-auto gap-0 p-0" sideOffset={8}>
        <div className="flex flex-col sm:flex-row">
          <div className="flex flex-row flex-wrap gap-1 border-b border-border p-2 sm:w-40 sm:flex-col sm:flex-nowrap sm:border-r sm:border-b-0">
            {visiblePresets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className={cn(
                  "rounded-md px-2.5 py-1.5 text-left text-sm transition-colors hover:bg-surface",
                  today && rangesEqual(draft, p.getRange(today))
                    ? "bg-surface font-medium text-brand"
                    : "text-ink-muted",
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
          {today && (
            <Calendar
              mode="range"
              numberOfMonths={2}
              selected={draft}
              onSelect={handleSelect}
              disabled={{ after: today }}
              defaultMonth={draft?.from ?? subDays(today, 30)}
              className="p-2"
            />
          )}
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-border px-3 py-2.5">
          <Button type="button" variant="ghost" size="sm" onClick={handleCancel}>
            Cancel
          </Button>
          <Button type="button" size="sm" disabled={!canApply} onClick={handleApply}>
            Apply
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Same picker as the dashboard for views whose API takes "the last N days".
 * Value in and out is `days` (so it fits URL state); the picked range's length is what counts.
 */
/** False on the server and during hydration, true afterwards (for values that depend on "now"). */
export function useMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function PeriodPicker({ days, onChange, maxDays = 90 }: { days: number; onChange: (days: number) => void; maxDays?: number }) {
  // "Today" differs between server and browser, so the range only exists once mounted.
  const mounted = useMounted();
  const range = useMemo(() => (mounted ? rangeFromDays(days, new Date()) : undefined), [mounted, days]);
  return <DateRangePicker value={range} onChange={(r) => onChange(daysFromRange(r, maxDays))} maxDays={maxDays} />;
}
