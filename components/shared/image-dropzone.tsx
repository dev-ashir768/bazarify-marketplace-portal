"use client";

import { useId, useRef, useState } from "react";
import { ImagePlus, Upload } from "lucide-react";

import { cn } from "@/lib/utils";

type ImageDropzoneProps = {
  accept?: string;
  maxMb?: number;
  /** CSS aspect ratio for the empty/preview frame, e.g. "1283/447". */
  aspect?: string;
  previewUrl?: string | null;
  error?: string | null;
  hint?: string | null;
  disabled?: boolean;
  label?: string;
  className?: string;
  onFile: (file: File | null) => void;
  onReject?: (message: string) => void;
};

export function ImageDropzone({
  accept = "image/jpeg,image/png,image/webp",
  maxMb = 10,
  aspect = "16/7",
  previewUrl,
  error,
  hint,
  disabled,
  label = "Image",
  className,
  onFile,
  onReject,
}: ImageDropzoneProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function take(file: File | null) {
    if (!file) {
      onFile(null);
      return;
    }
    if (!accept.split(",").some((t) => file.type === t.trim() || file.type.startsWith("image/"))) {
      onReject?.("Use a JPEG, PNG or WebP image.");
      return;
    }
    if (file.size > maxMb * 1024 * 1024) {
      onReject?.(`Image is larger than ${maxMb} MB.`);
      return;
    }
    onFile(file);
  }

  return (
    <div className={cn("grid gap-1.5", className)}>
      <span className="text-sm font-medium text-ink">{label}</span>
      <label
        htmlFor={inputId}
        onDragEnter={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (disabled) return;
          take(e.dataTransfer.files?.[0] ?? null);
        }}
        className={cn(
          "relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed transition-colors",
          "bg-surface/60 hover:border-brand/50 hover:bg-surface",
          dragging && "border-brand bg-brand/5",
          error ? "border-sale" : "border-border",
          disabled && "pointer-events-none opacity-60",
        )}
        style={{ aspectRatio: aspect }}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept}
          className="sr-only"
          disabled={disabled}
          onChange={(e) => {
            take(e.target.files?.[0] ?? null);
            e.target.value = "";
          }}
        />
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob / proxied preview
          <img src={previewUrl} alt="" className="absolute inset-0 size-full object-contain" />
        ) : (
          <div className="flex flex-col items-center gap-2 px-4 text-center">
            <span className="grid size-10 place-items-center rounded-full bg-background text-brand ring-1 ring-border">
              {dragging ? <Upload className="size-5" /> : <ImagePlus className="size-5" />}
            </span>
            <p className="text-sm font-medium text-ink">
              {dragging ? "Drop image here" : "Drag & drop, or click to browse"}
            </p>
            <p className="text-xs text-ink-muted">JPEG, PNG or WebP · up to {maxMb} MB</p>
          </div>
        )}
        {previewUrl && (
          <span className="absolute right-2 bottom-2 rounded-md bg-background/90 px-2 py-1 text-xs font-medium text-ink ring-1 ring-border">
            Change image
          </span>
        )}
      </label>
      {(error || hint) && (
        <p className={cn("text-xs", error ? "text-sale" : "text-ink-muted")} role={error ? "alert" : undefined}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
