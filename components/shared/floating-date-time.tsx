"use client";

import { useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, X } from "lucide-react";

import { FieldShell } from "@/components/shared/outlined-field";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const pad = (n: number) => String(n).padStart(2, "0");

/** Local "YYYY-MM-DDTHH:mm", the same shape a datetime-local input submits. */
function toLocalValue(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Floating-label date + time picker (shadcn Calendar in a Popover).
 * Submits `name` as local "YYYY-MM-DDTHH:mm" through a hidden input, or "" when empty,
 * so it drops into forms that read FormData.
 */
export function FloatingDateTime({
  label,
  name,
  defaultValue,
  hint,
  defaultTime = "00:00",
  className,
}: {
  label: string;
  name: string;
  /** ISO string or null. */
  defaultValue?: string | null;
  hint?: React.ReactNode;
  /** Time used when a day is picked before any time is set. */
  defaultTime?: string;
  className?: string;
}) {
  const [value, setValue] = useState<Date | undefined>(() => (defaultValue ? new Date(defaultValue) : undefined));
  const [open, setOpen] = useState(false);
  const id = `${name}-trigger`;
  const time = value ? `${pad(value.getHours())}:${pad(value.getMinutes())}` : defaultTime;

  const withTime = (day: Date, hhmm: string) => {
    const [h, m] = hhmm.split(":").map(Number);
    const d = new Date(day);
    d.setHours(h || 0, m || 0, 0, 0);
    return d;
  };

  return (
    <FieldShell label={label} name={name} hint={hint} htmlFor={id} filled={!!value} className={className}>
      <input type="hidden" name={name} value={value ? toLocalValue(value) : ""} />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={id}
          className="flex h-12.5 w-full items-center gap-2 bg-transparent px-4 text-left text-sm text-ink outline-none"
        >
          <span className="flex-1 truncate">{value ? format(value, "d MMM yyyy, HH:mm") : ""}</span>
          {!value && <CalendarIcon className="size-4 shrink-0 text-ink-muted" />}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0">
          <Calendar
            mode="single"
            selected={value}
            defaultMonth={value}
            onSelect={(day) => setValue(day ? withTime(day, time) : undefined)}
            captionLayout="dropdown"
          />
          <div className="flex items-center gap-2 border-t border-border p-2.5">
            <label htmlFor={`${name}-time`} className="text-xs text-ink-muted">
              Time
            </label>
            <input
              id={`${name}-time`}
              type="time"
              value={time}
              disabled={!value}
              onChange={(e) => value && e.target.value && setValue(withTime(value, e.target.value))}
              className="h-8 rounded-md border border-border bg-background px-2 text-sm disabled:opacity-50"
            />
            <Button type="button" size="sm" className="ml-auto" onClick={() => setOpen(false)}>
              Done
            </Button>
          </div>
        </PopoverContent>
      </Popover>
      {value && (
        <button
          type="button"
          aria-label={`Clear ${label}`}
          onClick={() => setValue(undefined)}
          className={cn("absolute top-[calc(50%+4px)] right-3 -translate-y-1/2 rounded p-1 text-ink-muted hover:text-ink")}
        >
          <X className="size-4" />
        </button>
      )}
    </FieldShell>
  );
}
