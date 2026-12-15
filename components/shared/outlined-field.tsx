"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

import { cn } from "@/lib/utils";

type BaseProps = {
  label: string;
  name: string;
  error?: string;
  hint?: React.ReactNode;
  className?: string;
};

export const outlinedControlClass =
  "h-12.5 w-full bg-transparent px-4 text-sm text-ink outline-none placeholder:text-transparent focus:placeholder:text-ink-muted/60 disabled:cursor-not-allowed disabled:opacity-60";

const floatedLabel = cn(
  "group-focus-within:top-2 group-focus-within:left-[18px] group-focus-within:text-xs",
  "group-has-[input[placeholder]:not(:placeholder-shown)]:top-2 group-has-[input[placeholder]:not(:placeholder-shown)]:left-[18px] group-has-[input[placeholder]:not(:placeholder-shown)]:text-xs",
  "group-has-[textarea:not(:placeholder-shown)]:top-2 group-has-[textarea:not(:placeholder-shown)]:left-[18px] group-has-[textarea:not(:placeholder-shown)]:text-xs",
  "group-data-[filled=true]:top-2 group-data-[filled=true]:left-[18px] group-data-[filled=true]:text-xs",
  "group-has-[input:autofill]:top-2 group-has-[input:autofill]:left-[18px] group-has-[input:autofill]:text-xs",
  "group-has-[input:-webkit-autofill]:top-2 group-has-[input:-webkit-autofill]:left-[18px] group-has-[input:-webkit-autofill]:text-xs",
);

const floatedLegend = cn(
  "group-focus-within:max-w-full group-focus-within:px-1.5",
  "group-has-[input[placeholder]:not(:placeholder-shown)]:max-w-full group-has-[input[placeholder]:not(:placeholder-shown)]:px-1.5",
  "group-has-[textarea:not(:placeholder-shown)]:max-w-full group-has-[textarea:not(:placeholder-shown)]:px-1.5",
  "group-data-[filled=true]:max-w-full group-data-[filled=true]:px-1.5",
  "group-has-[input:autofill]:max-w-full group-has-[input:autofill]:px-1.5",
  "group-has-[input:-webkit-autofill]:max-w-full group-has-[input:-webkit-autofill]:px-1.5",
);

type FieldShellProps = BaseProps & {
  filled?: boolean;
  /** id of the control the label points at; defaults to `name`. */
  htmlFor?: string;
  /** Tall control (textarea): the resting label sits on the first line, not the middle. */
  multiline?: boolean;
  children: React.ReactNode;
};

export function FieldShell({ label, name, error, hint, filled, htmlFor, multiline, className, children }: FieldShellProps) {
  return (
    <div className={className}>
      <div className="group relative pt-2" data-filled={filled ? "true" : undefined}>
        {children}

        <fieldset
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 bottom-0 m-0 rounded-md border border-ink/25 px-3 transition-colors",
            "group-focus-within:border-brand group-has-aria-invalid:border-sale",
          )}
        >
          <legend
            className={cn(
              "invisible block h-4 max-w-0 overflow-hidden px-0 text-xs whitespace-nowrap transition-[max-width,padding] duration-150",
              floatedLegend,
            )}
          >
            {label}
          </legend>
        </fieldset>

        {/* Clicks pass through to the control underneath. */}
        <label
          htmlFor={htmlFor ?? name}
          className={cn(
            "pointer-events-none absolute left-4 -translate-y-1/2 text-sm leading-none whitespace-nowrap text-ink-muted transition-all duration-150",
            multiline ? "top-7.5" : "top-[calc(50%+4px)]",
            "group-focus-within:text-brand group-has-aria-invalid:text-sale",
            floatedLabel,
          )}
        >
          {label}
        </label>
      </div>
      {error ? (
        <p id={`${name}-error`} className="mt-1.5 text-xs text-sale">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${name}-hint`} className="mt-1.5 text-xs text-ink-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export function OutlinedInput({
  label,
  name,
  error,
  hint,
  className,
  id,
  placeholder = " ",
  ...props
}: BaseProps & Omit<React.ComponentProps<"input">, "name">) {
  return (
    <FieldShell label={label} name={name} error={error} hint={hint} htmlFor={id ?? name} className={className}>
      <input
        id={id ?? name}
        name={name}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${name}-error` : hint ? `${name}-hint` : undefined}
        className={outlinedControlClass}
        {...props}
      />
    </FieldShell>
  );
}

export function OutlinedTextarea({
  label,
  name,
  error,
  hint,
  className,
  id,
  rows = 3,
  placeholder = " ",
  ...props
}: BaseProps & Omit<React.ComponentProps<"textarea">, "name">) {
  return (
    <FieldShell label={label} name={name} error={error} hint={hint} htmlFor={id ?? name} multiline className={className}>
      <textarea
        id={id ?? name}
        name={name}
        rows={rows}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${name}-error` : hint ? `${name}-hint` : undefined}
        className={cn(outlinedControlClass, "block h-auto min-h-20 resize-y pt-5 pb-3 leading-relaxed")}
        {...props}
      />
    </FieldShell>
  );
}

type PasswordProps = BaseProps &
  Omit<React.ComponentProps<"input">, "name" | "type"> & {
    autoComplete?: "current-password" | "new-password" | "password";
  };

/** Outlined password field with show/hide toggle (login, reset, profile). */
export function OutlinedPasswordInput({
  label,
  name,
  error,
  hint,
  className,
  id,
  placeholder = " ",
  autoComplete = "current-password",
  ...props
}: PasswordProps) {
  const [visible, setVisible] = useState(false);
  const inputId = id ?? name;
  return (
    <FieldShell label={label} name={name} error={error} hint={hint} htmlFor={inputId} className={className}>
      <div className="relative">
        <input
          id={inputId}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${name}-error` : hint ? `${name}-hint` : undefined}
          className={cn(outlinedControlClass, "pr-11")}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute top-1/2 right-3 -translate-y-1/2 text-ink-muted transition-colors hover:text-ink"
          aria-label={visible ? "Hide password" : "Show password"}
          tabIndex={-1}
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </FieldShell>
  );
}
