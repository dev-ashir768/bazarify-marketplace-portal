"use client";

import { useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, Clock, X } from "lucide-react";

import { FieldShell } from "@/components/shared/outlined-field";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const pad = (n: number) => String(n).padStart(2, "0");
const HOURS = Array.from({ length: 24 }, (_, i) => pad(i));
const MINUTES = Array.from({ length: 60 }, (_, i) => pad(i));

/** Local "YYYY-MM-DDTHH:mm", the same shape a datetime-local input submits. */
function toLocalValue(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function parseDefault(v?: string | null): Date | undefined {
  if (!v) return undefined;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

function withTime(day: Date, hour: string, minute: string) {
  const d = new Date(day);
  d.setHours(Number(hour) || 0, Number(minute) || 0, 0, 0);
  return d;
}

/**
 * Floating-label date + time picker (shadcn Calendar + Popover).
 * Submits `name` as local "YYYY-MM-DDTHH:mm" through a hidden input, or "" when empty.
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
  const [value, setValue] = useState<Date | undefined>(() => parseDefault(defaultValue));
  const [seenDefault, setSeenDefault] = useState(defaultValue);
  if (seenDefault !== defaultValue) {
    setSeenDefault(defaultValue);
    setValue(parseDefault(defaultValue));
  }
  const [draft, setDraft] = useState<Date | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const id = `${name}-trigger`;
  const [defaultHour, defaultMinute] = defaultTime.split(":");

  function handleOpenChange(next: boolean) {
    if (next) setDraft(value);
    setOpen(next);
  }

  const hour = draft ? pad(draft.getHours()) : (defaultHour ?? "00");
  const minute = draft ? pad(draft.getMinutes()) : (defaultMinute ?? "00");

  function setHour(h: string) {
    setDraft((prev) => withTime(prev ?? new Date(), h, minute));
  }
  function setMinute(m: string) {
    setDraft((prev) => withTime(prev ?? new Date(), hour, m));
  }

  function handleApply() {
    setValue(draft);
    setOpen(false);
  }

  function handleCancel() {
    setDraft(value);
    setOpen(false);
  }

  function handleClear() {
    setValue(undefined);
    setDraft(undefined);
  }

  return (
    <FieldShell label={label} name={name} hint={hint} htmlFor={id} filled={!!value} className={className}>
      <input type="hidden" name={name} value={value ? toLocalValue(value) : ""} />
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger
          id={id}
          className="flex h-12.5 w-full items-center gap-2 bg-transparent px-4 text-left text-sm text-ink outline-none"
        >
          <span className="flex-1 truncate">{value ? format(value, "d MMM yyyy, HH:mm") : ""}</span>
          {!value && <CalendarIcon className="size-4 shrink-0 text-ink-muted" />}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto gap-0 overflow-hidden p-0" sideOffset={8}>
          <Calendar
            mode="single"
            selected={draft}
            defaultMonth={draft ?? value}
            onSelect={(day) => {
              if (!day) {
                setDraft(undefined);
                return;
              }
              setDraft(withTime(day, hour, minute));
            }}
          />
          <div className="flex items-center gap-2 border-t border-border px-3 py-2.5">
            <Clock className="size-4 shrink-0 text-ink-muted" />
            <span className="text-xs text-ink-muted">Time</span>
            <div className="ml-auto flex items-center gap-1.5">
              <select
                aria-label="Hour"
                value={hour}
                disabled={!draft}
                onChange={(e) => setHour(e.target.value)}
                className={cn(
                  "h-8 rounded-md border border-border bg-background px-2 text-sm tabular-nums outline-none focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/30",
                  "disabled:cursor-not-allowed disabled:opacity-50",
                )}
              >
                {HOURS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              <span className="text-ink-muted">:</span>
              <select
                aria-label="Minute"
                value={minute}
                disabled={!draft}
                onChange={(e) => setMinute(e.target.value)}
                className={cn(
                  "h-8 rounded-md border border-border bg-background px-2 text-sm tabular-nums outline-none focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/30",
                  "disabled:cursor-not-allowed disabled:opacity-50",
                )}
              >
                {MINUTES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 border-t border-border px-3 py-2.5">
            <Button type="button" variant="ghost" size="sm" onClick={handleCancel}>
              Cancel
            </Button>
            <Button type="button" size="sm" disabled={!draft} onClick={handleApply}>
              Apply
            </Button>
          </div>
        </PopoverContent>
      </Popover>
      {value && (
        <button
          type="button"
          aria-label={`Clear ${label}`}
          onClick={handleClear}
          className={cn(
            "absolute top-[calc(50%+4px)] right-3 -translate-y-1/2 rounded p-1 text-ink-muted hover:text-ink",
          )}
        >
          <X className="size-4" />
        </button>
      )}
    </FieldShell>
  );
}
