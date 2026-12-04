"use client";

import { useState } from "react";
import Link from "next/link";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, RefreshCw, Star, X } from "lucide-react";

import { FilterBar, SelectFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { Pager } from "@/components/shared/pager";
import { QueryError } from "@/components/shared/query-error";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { portalHref } from "@/config/routes";
import { useCan } from "@/features/auth/hooks/use-session";
import { useUrlState } from "@/hooks/use-url-state";
import { toApiError } from "@/lib/api-error";
import { formatDateTime, formatNumber, humanize } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { listImages, reorderImages, reprocessImage, updateImage, type AdminImage } from "@/services/catalog.service";

const LIMIT = 48;
const QUALITY = ["approved", "low_resolution", "blurry", "invalid", "inaccessible", "processing_failed", "processing"];

/** Optimised image via our media endpoint (falls back to the vendor URL while it's being made). */
const media = (id: string, variant = "small") => `/api/bff/media/${id}/${variant}`;

function ImageSheet({ img, onClose }: { img: AdminImage; onClose: () => void }) {
  const qc = useQueryClient();
  const canManage = useCan("images:manage");
  const refresh = () => qc.invalidateQueries({ queryKey: ["catalog", "images"] });
  const onError = (e: unknown) => toast.add({ title: "Action failed", description: toApiError(e).display, type: "error" });
  const save = useMutation({
    mutationFn: (body: Parameters<typeof updateImage>[1]) => updateImage(img.id, body),
    onSuccess: () => {
      refresh();
      qc.invalidateQueries({ queryKey: queryKeys.catalog.product(img.product_id) });
      toast.add({ title: "Image saved", type: "success" });
      onClose();
    },
    onError,
  });
  const reprocess = useMutation({
    mutationFn: () => reprocessImage(img.id),
    onSuccess: () => toast.add({ title: "Re-processing queued", description: "Downloads and checks the image again.", type: "success" }),
    onError,
  });
  const rows: [string, React.ReactNode][] = [
    ["Quality", <StatusBadge key="q" status={img.quality_status} />],
    ["Processing", humanize(img.processing_status)],
    ["Size", img.original_width ? `${img.original_width} × ${img.original_height} ${img.original_format ?? ""}` : "—"],
    ["File", img.original_file_size ? `${formatNumber(Math.round(img.original_file_size / 1024))} KB` : "—"],
    ["Sharpness", img.sharpness ?? "—"],
    ["Variants", Object.keys(img.available_variants ?? {}).join(", ") || "—"],
    ["Checked", formatDateTime(img.last_checked_at)],
  ];
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Image</SheetTitle>
          <SheetDescription>
            <Link href={`${portalHref("/catalog/products")}/${img.product_id}`} className="text-brand">Open product</Link>
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-4 px-4 pb-6">
          {/* eslint-disable-next-line @next/next/no-img-element -- served by the media endpoint */}
          <img src={media(img.id, "large")} alt={img.alt_text ?? ""} className="aspect-square w-full rounded-xl bg-surface object-contain ring-1 ring-border" />
          {img.error_message && <p className="rounded-md bg-sale-soft p-2 text-xs text-sale">{img.error_message}</p>}
          <div>
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between border-b border-border py-1.5 text-sm">
                <span className="text-ink-muted">{k}</span>
                <span>{v}</span>
              </div>
            ))}
          </div>
          <p className="break-all text-xs text-ink-muted">
            Source: <a href={img.upgraded_url ?? img.provider_image_url} target="_blank" rel="noreferrer" className="text-brand">{img.upgraded_url ?? img.provider_image_url}</a>
            {img.upgraded_url && " (larger copy found)"}
          </p>
          {canManage && (
            <form
              className="grid gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                save.mutate({ alt_text: String(new FormData(e.currentTarget).get("alt")).trim() || null });
              }}
            >
              <div className="grid gap-1.5">
                <Label htmlFor="alt">Alt text (accessibility, SEO)</Label>
                <Input id="alt" name="alt" defaultValue={img.alt_text ?? ""} maxLength={300} />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" size="sm" disabled={save.isPending}>Save alt text</Button>
                {!img.is_primary && (
                  <Button type="button" size="sm" variant="outline" disabled={save.isPending} onClick={() => save.mutate({ is_primary: true })}>
                    <Star className="size-3.5" /> Make main image
                  </Button>
                )}
                <Button type="button" size="sm" variant="outline" disabled={reprocess.isPending} onClick={() => reprocess.mutate()}>
                  <RefreshCw className="size-3.5" /> Re-process
                </Button>
              </div>
            </form>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function ImagesView() {
  const url = useUrlState();
  const qc = useQueryClient();
  const canManage = useCan("images:manage");
  const [open, setOpen] = useState<AdminImage | null>(null);
  const productId = url.get("product");
  const filters = {
    product_id: productId,
    quality_status: url.get("quality"),
    include_inactive: url.get("inactive") === "1",
    limit: productId ? 100 : LIMIT,
    offset: url.getNumber("offset", 0),
  };
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: queryKeys.catalog.images(filters),
    queryFn: () => listImages(filters),
    placeholderData: keepPreviousData,
  });
  const reorder = useMutation({
    mutationFn: (ids: string[]) => reorderImages(productId!, ids),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["catalog", "images"] });
      qc.invalidateQueries({ queryKey: queryKeys.catalog.product(productId!) });
    },
    onError: (e) => toast.add({ title: "Couldn't reorder", description: toApiError(e).display, type: "error" }),
  });
  const items = data?.items ?? [];
  const move = (i: number, dir: -1 | 1) => {
    const ids = items.map((x) => x.id);
    [ids[i], ids[i + dir]] = [ids[i + dir], ids[i]];
    reorder.mutate(ids);
  };

  return (
    <div>
      <PageHeader
        title="Images"
        description={productId ? "This product's images, in display order. The first good image is shown in listings." : "Product images: quality checks, optimised copies, problems to fix."}
        actions={
          productId && (
            <Button variant="outline" onClick={() => url.set({ product: undefined })}>
              <X className="size-4" /> All images
            </Button>
          )
        }
      />
      <FilterBar>
        <SelectFilter
          label="Quality"
          allLabel="Any quality"
          value={filters.quality_status}
          onChange={(quality) => url.set({ quality })}
          options={QUALITY.map((q) => ({ value: q, label: humanize(q) }))}
        />
        <SelectFilter
          label="Active"
          allLabel="Active images"
          value={url.get("inactive")}
          onChange={(inactive) => url.set({ inactive })}
          options={[{ value: "1", label: "Include removed images" }]}
        />
      </FilterBar>
      {error && <QueryError error={error} onRetry={() => refetch()} />}
      {isLoading && <Skeleton className="h-64 w-full" />}
      {data && items.length === 0 && <p className="rounded-lg border border-border bg-background p-8 text-center text-sm text-ink-muted">No images match.</p>}
      <div className={`grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 ${isFetching ? "opacity-70" : ""}`}>
        {items.map((img, i) => (
          <div key={img.id} className="group overflow-hidden rounded-xl bg-background ring-1 ring-border">
            <button type="button" onClick={() => setOpen(img)} className="block w-full" aria-label="Open image details">
              {/* eslint-disable-next-line @next/next/no-img-element -- served by the media endpoint */}
              <img src={media(img.id)} alt={img.alt_text ?? ""} loading="lazy" className="aspect-square w-full bg-surface object-cover" />
            </button>
            <div className="flex items-center justify-between gap-1 p-2">
              <span className="flex flex-wrap gap-1">
                <StatusBadge status={img.quality_status} />
                {img.is_primary && <StatusBadge tone="info" label="Main" />}
                {img.duplicate_of_id && <StatusBadge label="Duplicate" />}
              </span>
              {productId && canManage && (
                <span className="flex">
                  <Button size="icon-xs" variant="ghost" aria-label="Move earlier" disabled={i === 0 || reorder.isPending} onClick={() => move(i, -1)}>
                    <ArrowUp className="size-3" />
                  </Button>
                  <Button size="icon-xs" variant="ghost" aria-label="Move later" disabled={i === items.length - 1 || reorder.isPending} onClick={() => move(i, 1)}>
                    <ArrowDown className="size-3" />
                  </Button>
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
      {!productId && <Pager total={data?.total} limit={LIMIT} offset={filters.offset} onOffset={(offset) => url.set({ offset }, { resetOffset: false })} />}
      {open && <ImageSheet img={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
