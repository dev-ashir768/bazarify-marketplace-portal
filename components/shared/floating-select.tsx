"use client";

import { useRef, useState } from "react";
import Select, { components, type InputProps, type MenuPlacement, type SingleValue } from "react-select";

import { cn } from "@/lib/utils";

import { FieldShell } from "./outlined-field";

export type SelectOption = { value: string; label: string };

function SearchInput(props: InputProps<SelectOption, false>) {
  return <components.Input {...props} autoComplete="bazarify-no-autofill" />;
}

type FloatingSelectProps = {
  /** Floats above the value once something is chosen (same look as the storefront). */
  label: string;
  /** Field name: also submitted with the form through a hidden input. */
  name: string;
  options: readonly (SelectOption | string)[];
  /** Controlled value ("" / undefined = nothing chosen). Leave out and use `defaultValue` in plain forms. */
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (value: string | undefined) => void;
  onBlur?: () => void;
  isClearable?: boolean;
  isSearchable?: boolean;
  isDisabled?: boolean;
  required?: boolean;
  error?: string;
  placeholder?: string;
  noOptionsText?: string;
  menuPlacement?: MenuPlacement;
  /**
   * Render the menu at the page level so cards (overflow: hidden), table headers and frames can't
   * clip or cover it. Default: on, except inside dialogs/sheets, which treat clicks outside
   * themselves as "close" (there the menu opens in place).
   */
  portalMenu?: boolean;
  className?: string;
  inputRef?: (instance: { focus: () => void } | null) => void;
};

export function FloatingSelect({
  label,
  name,
  options,
  value,
  defaultValue,
  onChange,
  onBlur,
  isClearable = true,
  isSearchable,
  isDisabled,
  required,
  error,
  placeholder = "Select…",
  noOptionsText = "No options",
  menuPlacement = "auto",
  portalMenu,
  className,
  inputRef,
}: FloatingSelectProps) {
  const items: SelectOption[] = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  const controlled = value !== undefined;
  const [own, setOwn] = useState<string | null | undefined>(defaultValue);
  const current = controlled ? value : own;
  const selected = items.find((item) => item.value === current) ?? null;
  const inputId = `${name}-select`;
  const box = useRef<HTMLDivElement>(null);
  // Decided when the menu opens (an event, not render), so it follows where the field is.
  const [inDialog, setInDialog] = useState(false);
  const portal = portalMenu ?? !inDialog;

  return (
    <FieldShell label={label} name={inputId} error={error} filled={selected !== null} className={className}>
      <div ref={box} className="contents">
      <Select<SelectOption, false>
        unstyled
        name={name}
        required={required}
        isClearable={isClearable}
        // Long lists get type-to-filter; short ones open like a plain dropdown.
        isSearchable={isSearchable ?? items.length > 8}
        isDisabled={isDisabled}
        instanceId={name}
        inputId={inputId}
        components={{ Input: SearchInput }}
        ref={inputRef}
        options={items}
        value={selected}
        onChange={(option: SingleValue<SelectOption>) => {
          if (!controlled) setOwn(option?.value ?? null);
          onChange?.(option?.value || undefined);
        }}
        onBlur={onBlur}
        onMenuOpen={() => setInDialog(!!box.current?.closest('[role="dialog"], [role="alertdialog"]'))}
        placeholder={placeholder}
        noOptionsMessage={() => noOptionsText}
        menuPlacement={menuPlacement}
        menuPortalTarget={portal && typeof document !== "undefined" ? document.body : undefined}
        menuPosition={portal ? "fixed" : "absolute"}
        // Fixed menus don't follow the page: close on scroll instead of floating detached.
        closeMenuOnScroll={portal ? (e) => !(e.target instanceof Element && e.target.closest(".bz-select-menu")) : false}
        // react-select sets z-index 1 inline on these; classes can't beat it.
        styles={{ menuPortal: (base) => ({ ...base, zIndex: 60 }), menu: (base) => ({ ...base, zIndex: 50 }) }}
        aria-invalid={error ? true : undefined}
        aria-errormessage={error ? `${inputId}-error` : undefined}
        classNames={{
          control: ({ isDisabled: off }) =>
            cn("min-h-12.5! cursor-pointer bg-transparent pr-3 pl-4 text-sm text-ink", off && "cursor-not-allowed opacity-60"),
          valueContainer: () => "gap-1",
          placeholder: () => "text-transparent group-focus-within:text-ink-muted/60",
          singleValue: () => "text-ink",
          input: () => "text-ink",
          indicatorsContainer: () => "gap-1",
          clearIndicator: () => "rounded-md p-1 text-ink-muted transition-colors hover:bg-surface hover:text-sale",
          indicatorSeparator: () => "hidden",
          dropdownIndicator: ({ isFocused, selectProps }) =>
            cn("rounded-md p-1 text-ink transition-transform", isFocused && "text-brand", selectProps.menuIsOpen && "rotate-180"),
          menu: () => "bz-select-menu z-50 my-2 overflow-hidden rounded-md border border-input bg-white p-1 shadow-lg",
          menuList: () => "max-h-64",
          option: ({ isFocused, isSelected }) =>
            cn(
              "cursor-pointer rounded-md px-3 py-2.5 text-sm text-ink",
              isFocused && !isSelected && "bg-brand/5",
              isSelected && "bg-brand font-medium text-white",
            ),
          noOptionsMessage: () => "px-3 py-2.5 text-sm text-ink-muted",
        }}
      />
      </div>
    </FieldShell>
  );
}
