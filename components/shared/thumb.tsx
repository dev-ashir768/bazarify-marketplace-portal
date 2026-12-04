import { mediaSrc } from "@/lib/media";
import { cn } from "@/lib/utils";

/** Small square product image (API media URL). */
export function Thumb({ src, alt = "", className }: { src?: string | null; alt?: string; className?: string }) {
  const url = mediaSrc(src);
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element -- media endpoint serves optimised AVIF/WebP already
    <img src={url} alt={alt} loading="lazy" className={cn("size-10 shrink-0 rounded-md bg-surface object-cover", className)} />
  ) : (
    <div className={cn("size-10 shrink-0 rounded-md bg-surface", className)} />
  );
}
