"use client";

import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";

import { cn } from "@/lib/utils";

const control =
  "h-9 rounded-lg border border-border bg-background px-3 text-sm text-ink outline-none focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20";

/** Search box that reports its value after the user stops typing (300 ms). */
export function SearchFilter({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  placeholder: string;
  className?: string;
}) {
  const [text, setText] = useState(value ?? "");
  useEffect(() => {
    const t = setTimeout(() => {
      if ((text.trim() || undefined) !== (value || undefined)) onChange(text.trim() || undefined);
    }, 300);
    return () => clearTimeout(t);
  }, [text, value, onChange]);
  return (
    <div className={cn("relative w-full sm:w-72", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" />
      <input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={cn(control, "w-full pl-9", text && "pr-8")}
      />
      {text && (
        <button type="button" aria-label="Clear search" onClick={() => setText("")} className="absolute top-1/2 right-2 -translate-y-1/2 text-ink-muted hover:text-ink">
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}

export function SelectFilter({
  value,
  onChange,
  options,
  allLabel,
  label,
  className,
}: {
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  options: { value: string; label: string }[];
  allLabel: string;
  label: string;
  className?: string;
}) {
  return (
    <select
      aria-label={label}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value || undefined)}
      className={cn(control, "pr-8", className)}
    >
      <option value="">{allLabel}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function FilterBar({ children }: { children: React.ReactNode }) {
  return <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">{children}</div>;
}
