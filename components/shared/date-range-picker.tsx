"use client";

import { useEffect, useState } from "react";
import { addDays, format, differenceInCalendarDays, subDays, startOfDay } from "date-fns";
import { CalendarIcon } from "lucide-react";
import type { DateRange } from "react-day-picker";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const PRESETS = [
  { label: "Last 7 days", days: 7 },
  { label: "Last 30 days", days: 30 },
  { label: "Last 90 days", days: 90 },
] as const;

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

  useEffect(() => {
    if (!open) return;
    const end = startOfDay(new Date());
    setToday(end);
    setDraft(value?.from ? value : rangeFromDays(DEFAULT_DAYS, end));
  }, [open, value]);

  const label =
    value?.from && value?.to
      ? value.from.getTime() === value.to.getTime()
        ? format(value.from, "dd MMM yyyy")
        : `${format(value.from, "dd MMM yyyy")} – ${format(value.to, "dd MMM yyyy")}`
      : value?.from
        ? format(value.from, "dd MMM yyyy")
        : "Pick a date range";

  const canApply = !!(draft?.from && draft?.to);

  function applyPreset(days: number) {
    if (!today) return;
    setDraft(rangeFromDays(days, today));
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
    const end = today ?? startOfDay(new Date());
    const reset = rangeFromDays(DEFAULT_DAYS, end);
    setDraft(reset);
    onChange(reset);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            className={cn(
              "h-9 min-w-[240px] justify-start gap-2 rounded-md border-border bg-background px-3 text-sm font-normal text-ink",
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
          <div className="flex flex-row gap-1 border-b border-border p-2 sm:w-36 sm:flex-col sm:border-r sm:border-b-0">
            {PRESETS.map((p) => (
              <button
                key={p.days}
                type="button"
                onClick={() => applyPreset(p.days)}
                className={cn(
                  "rounded-md px-2.5 py-1.5 text-left text-sm transition-colors hover:bg-surface",
                  today &&
                    daysFromRange(draft, maxDays) === p.days &&
                    draft?.to &&
                    startOfDay(draft.to).getTime() === today.getTime()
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
