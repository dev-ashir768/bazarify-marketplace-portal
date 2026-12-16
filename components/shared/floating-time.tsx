"use client";

import { useState } from "react";
import { Clock } from "lucide-react";

import { FieldShell } from "@/components/shared/outlined-field";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const pad = (n: number) => String(n).padStart(2, "0");
const HOURS = Array.from({ length: 24 }, (_, i) => pad(i));
const MINUTES = Array.from({ length: 60 }, (_, i) => pad(i));

function Column({ items, value, onPick, label }: { items: string[]; value: string; onPick: (v: string) => void; label: string }) {
  return (
    <div role="listbox" aria-label={label} className="flex h-56 w-14 flex-col gap-0.5 overflow-y-auto p-1">
      {items.map((v) => (
        <button
          key={v}
          type="button"
          role="option"
          aria-selected={v === value}
          ref={(el) => {
            if (el && v === value) el.scrollIntoView({ block: "center" });
          }}
          onClick={() => onPick(v)}
          className={cn(
            "rounded-md py-1.5 text-sm tabular-nums transition-colors",
            v === value ? "bg-brand text-primary-foreground" : "text-ink hover:bg-surface",
          )}
        >
          {v}
        </button>
      ))}
    </div>
  );
}

/** Floating-label 24-hour time picker (shadcn Popover). Controlled: value is "HH:MM". */
export function FloatingTime({
  label,
  name,
  value,
  onChange,
  hint,
  className,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  hint?: React.ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [h = "00", m = "00"] = value.split(":");
  const id = `${name}-trigger`;
  return (
    <FieldShell label={label} name={name} hint={hint} htmlFor={id} filled className={className}>
      <input type="hidden" name={name} value={value} />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger id={id} className="flex h-12.5 w-full items-center gap-2 bg-transparent px-4 text-left text-sm text-ink outline-none">
          <span className="flex-1 tabular-nums">{value}</span>
          <Clock className="size-4 shrink-0 text-ink-muted" />
        </PopoverTrigger>
        <PopoverContent align="start" sideOffset={8} className="w-auto gap-0 p-0">
          <div className="flex divide-x divide-border">
            <Column label="Hour" items={HOURS} value={h} onPick={(v) => onChange(`${v}:${m}`)} />
            <Column label="Minute" items={MINUTES} value={m} onPick={(v) => onChange(`${h}:${v}`)} />
          </div>
        </PopoverContent>
      </Popover>
    </FieldShell>
  );
}
