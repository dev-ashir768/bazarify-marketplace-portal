"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";

import { FloatingSelect } from "./floating-select";
import { FieldShell, outlinedControlClass } from "./outlined-field";

/** Search box (floating label) that reports its value after the user stops typing (300 ms). */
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
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    // The URL changed (e.g. filters reset): show it. Adjusting state while rendering, not in an effect.
    setSeen(value);
    setText(value ?? "");
  }
  useEffect(() => {
    const t = setTimeout(() => {
      if ((text.trim() || undefined) !== (value || undefined)) onChange(text.trim() || undefined);
    }, 300);
    return () => clearTimeout(t);
  }, [text, value, onChange]);
  const id = `search-${placeholder.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <FieldShell label={placeholder} name={id} className={cn("w-full", className)}>
      <input
        id={id}
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder=" "
        autoComplete="off"
        className={cn(outlinedControlClass, "[&::-webkit-search-cancel-button]:hidden", text && "pr-10")}
      />
      {text && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => setText("")}
          className="absolute top-[calc(50%+4px)] right-3 z-10 -translate-y-1/2 rounded-md p-1 text-ink-muted hover:bg-surface hover:text-sale"
        >
          <X className="size-4" />
        </button>
      )}
    </FieldShell>
  );
}

/** Floating-label dropdown filter; clearing it means "all". */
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
    <FloatingSelect
      label={label}
      name={`filter-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
      options={options}
      value={value ?? ""}
      onChange={onChange}
      placeholder={allLabel}
      portalMenu
      className={cn("w-full", className)}
    />
  );
}

export function FilterBar({ children }: { children: React.ReactNode }) {
  return <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">{children}</div>;
}
