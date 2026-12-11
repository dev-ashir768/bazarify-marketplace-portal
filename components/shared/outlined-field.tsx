import { cn } from "@/lib/utils";

type BaseProps = {
  label: string;
  name: string;
  error?: string;
  className?: string;
};

export const outlinedControlClass =
  "h-12.5 w-full bg-transparent px-4 text-sm text-ink outline-none placeholder:text-transparent focus:placeholder:text-ink-muted/60";

const floatedLabel = cn(
  "group-focus-within:top-2 group-focus-within:left-[18px] group-focus-within:text-xs",
  "group-has-[input[placeholder]:not(:placeholder-shown)]:top-2 group-has-[input[placeholder]:not(:placeholder-shown)]:left-[18px] group-has-[input[placeholder]:not(:placeholder-shown)]:text-xs",
  "group-data-[filled=true]:top-2 group-data-[filled=true]:left-[18px] group-data-[filled=true]:text-xs",
  // Browser autofill: Chrome hides the value from the page until the user interacts, so the
  // input still counts as :placeholder-shown. :autofill is set immediately, so float on it too.
  "group-has-[input:autofill]:top-2 group-has-[input:autofill]:left-[18px] group-has-[input:autofill]:text-xs",
  "group-has-[input:-webkit-autofill]:top-2 group-has-[input:-webkit-autofill]:left-[18px] group-has-[input:-webkit-autofill]:text-xs",
);

const floatedLegend = cn(
  "group-focus-within:max-w-full group-focus-within:px-1.5",
  "group-has-[input[placeholder]:not(:placeholder-shown)]:max-w-full group-has-[input[placeholder]:not(:placeholder-shown)]:px-1.5",
  "group-data-[filled=true]:max-w-full group-data-[filled=true]:px-1.5",
  "group-has-[input:autofill]:max-w-full group-has-[input:autofill]:px-1.5",
  "group-has-[input:-webkit-autofill]:max-w-full group-has-[input:-webkit-autofill]:px-1.5",
);

type FieldShellProps = BaseProps & {
  filled?: boolean;
  children: React.ReactNode;
};

export function FieldShell({ label, name, error, filled, className, children }: FieldShellProps) {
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
          htmlFor={name}
          className={cn(
            "pointer-events-none absolute top-[calc(50%+4px)] left-4 -translate-y-1/2 text-sm leading-none whitespace-nowrap text-ink-muted transition-all duration-150",
            "group-focus-within:text-brand group-has-aria-invalid:text-sale",
            floatedLabel,
          )}
        >
          {label}
        </label>
      </div>
      {error && (
        <p id={`${name}-error`} className="mt-1.5 text-xs text-sale">
          {error}
        </p>
      )}
    </div>
  );
}

export function OutlinedInput({
  label,
  name,
  error,
  className,
  placeholder = " ",
  ...props
}: BaseProps & Omit<React.ComponentProps<"input">, "name">) {
  return (
    <FieldShell label={label} name={name} error={error} className={className}>
      <input
        id={name}
        name={name}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${name}-error` : undefined}
        className={outlinedControlClass}
        {...props}
      />
    </FieldShell>
  );
}
