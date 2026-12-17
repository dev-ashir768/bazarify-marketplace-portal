"use client";

import { useQuery } from "@tanstack/react-query";
import { TriangleAlert } from "lucide-react";

import { apiClient } from "@/lib/api-client";
import { formatNumber } from "@/lib/format";

type Reason = { reason: string; count: number; hosts: string[] };

/**
 * Turns the stored error text into what it means and what to do. The text comes from the image
 * pipeline (fetcher / Pillow), so match on its wording.
 */
export function explainImageError(raw: string | null | undefined): { title: string; fix: string } {
  const e = (raw ?? "").toLowerCase();
  if (/http (404|410)/.test(e)) return { title: "Vendor removed the photo (404)", fix: "The link is dead. The next vendor sync replaces it, or hide the product if the vendor no longer has it." };
  if (/http (401|403)/.test(e)) return { title: "Vendor blocks our server (403)", fix: "Their server refuses image downloads from us. Ask the vendor to allow our server, or upload the image by hand." };
  if (/http 429/.test(e)) return { title: "Vendor rate-limited us (429)", fix: "Too many requests at once. Re-process later; it retries daily by itself." };
  if (/http 5\d\d/.test(e)) return { title: "Vendor server error (5xx)", fix: "Their server was down. Re-process, it also retries daily by itself." };
  if (/timeout|timed out|readerror|connecterror|remoteprotocol/.test(e)) return { title: "Vendor server too slow or unreachable", fix: "Temporary in most cases. Re-process; it retries daily by itself." };
  if (/dns resolution/.test(e)) return { title: "Vendor's image host doesn't exist", fix: "The image link points to a host that no longer resolves. Wait for the next vendor sync." };
  if (/not allowed|allowed domain|blocked/.test(e)) return { title: "Image host not allowed", fix: "Add this host to the vendor's \"allowed image domains\" (Providers → the vendor), then re-process." };
  if (/content-type/.test(e)) return { title: "Not an image file", fix: "The link returns a web page or another file type instead of a photo (often an expired link)." };
  if (/aspect ratio/.test(e)) return { title: "Banner-shaped, not a product photo", fix: "Far wider or taller than a product photo. Replace it on the vendor side." };
  if (/unsupported format|not a readable|corrupt/.test(e)) return { title: "Corrupt or unsupported file", fix: "The file can't be read. Replace it on the vendor side." };
  if (/exceed|limit|too large|bytes/.test(e)) return { title: "File too large", fix: "Bigger than the size limit. Raise it under Settings → Images, or replace the photo." };
  return { title: raw?.slice(0, 60) || "Unknown problem", fix: "Open the image for details, then re-process." };
}

/** Why the broken images are broken, grouped, so the fix is clear before opening a single one. */
export function ImageProblems() {
  const { data } = useQuery({
    queryKey: ["catalog", "images", "problems"],
    queryFn: async () => (await apiClient.get<Reason[]>("/admin/images/problems")).data,
  });
  if (!data?.length) return null;
  return (
    <section aria-label="Why images are broken" className="mb-4 rounded-2xl bg-sale-soft/60 p-4 ring-1 ring-sale/15">
      <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
        <TriangleAlert className="size-4 text-sale" /> Why images are broken
      </h2>
      <ul className="grid gap-2 md:grid-cols-2">
        {data.map((r) => {
          const x = explainImageError(r.reason);
          return (
            <li key={r.reason} className="rounded-xl bg-card px-3 py-2 text-sm ring-1 ring-border/60">
              <p className="flex items-baseline justify-between gap-3">
                <span className="font-medium text-ink">{x.title}</span>
                <span className="shrink-0 font-semibold text-sale tabular-nums">{formatNumber(r.count)}</span>
              </p>
              <p className="text-xs text-ink-muted">{x.fix}</p>
              {r.hosts.length > 0 && <p className="mt-0.5 truncate text-[11px] text-ink-muted/80">{r.hosts.join(", ")}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
