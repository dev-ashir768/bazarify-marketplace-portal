"use client";

import { useState } from "react";
import Link from "next/link";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, RefreshCw, Star, X } from "lucide-react";

import { OutlinedInput } from "@/components/shared/outlined-field";
import { SelectFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { Pager } from "@/components/shared/pager";
import { QueryError } from "@/components/shared/query-error";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { portalHref } from "@/config/routes";
import { useCan } from "@/features/auth/hooks/use-session";
import { useUrlState } from "@/hooks/use-url-state";
import { toApiError } from "@/lib/api-error";
import { formatDateTime, formatNumber, humanize } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { listImages, reorderImages, reprocessImage, reprocessImages, updateImage, type AdminImage } from "@/services/catalog.service";
import { IconButton } from "@/components/shared/icon-button";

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
              <OutlinedInput label="Alt text (accessibility, SEO)" id="alt" name="alt" defaultValue={img.alt_text ?? ""} maxLength={300} />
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

const PROCESSING = ["pending", "processing", "done", "failed"];

/** Selected cards, or "every image matching the filters" (can be more than one page). */
type Selection = { ids: Set<string>; all: boolean };
type ReprocessBody = Parameters<typeof reprocessImages>[0];

function BulkBar({
  pageIds,
  total,
  sel,
  setSel,
  filters,
}: {
  pageIds: string[];
  total: number;
  sel: Selection;
  setSel: (s: Selection) => void;
  filters: { product_id?: string; quality_status?: string; include_inactive: boolean; processing_status?: string };
}) {
  const qc = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const pageAll = pageIds.length > 0 && pageIds.every((id) => sel.ids.has(id));
  const count = sel.all ? total : sel.ids.size;
  const run = useMutation({
    mutationFn: () =>
      reprocessImages(
        sel.all
          ? {
              all_matching: true,
              include_inactive: filters.include_inactive,
              product_id: filters.product_id || null,
              quality_status: (filters.quality_status || null) as ReprocessBody["quality_status"],
              processing_status: (filters.processing_status || null) as ReprocessBody["processing_status"],
            }
          : { all_matching: false, include_inactive: false, image_ids: [...sel.ids] },
      ),
    onSuccess: ({ queued }) => {
      setConfirming(false);
      setSel({ ids: new Set(), all: false });
      qc.invalidateQueries({ queryKey: ["catalog", "images"] });
      toast.add({ title: `Re-processing ${formatNumber(queued)} images`, description: "They're downloaded and checked again in the background.", type: "success" });
    },
    onError: (e) => {
      setConfirming(false);
      toast.add({ title: "Couldn't start re-processing", description: toApiError(e).display, type: "error" });
    },
  });

  return (
    <div className="sticky top-0 z-20 mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-background/95 px-3 py-2 ring-1 ring-border backdrop-blur">
      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <Checkbox
          checked={pageAll || sel.all}
          indeterminate={!pageAll && !sel.all && sel.ids.size > 0}
          onCheckedChange={(on) => setSel({ ids: on ? new Set(pageIds) : new Set(), all: false })}
          aria-label="Select every image on this page"
        />
        {count > 0 ? <span className="font-medium">{formatNumber(count)} selected</span> : <span className="text-ink-muted">Select page</span>}
      </label>
      {pageAll && !sel.all && total > pageIds.length && (
        <button type="button" className="text-sm font-medium text-brand hover:underline" onClick={() => setSel({ ids: new Set(), all: true })}>
          Select all {formatNumber(total)} matching
        </button>
      )}
      {sel.all && <span className="text-sm text-ink-muted">Every image matching the filters, on all pages.</span>}
      <span className="ml-auto flex items-center gap-2">
        {count > 0 && (
          <>
            <Button size="sm" variant="ghost" onClick={() => setSel({ ids: new Set(), all: false })}>
              Clear
            </Button>
            <Button size="sm" disabled={run.isPending} onClick={() => (count > 1 ? setConfirming(true) : run.mutate())}>
              <RefreshCw className="size-3.5" /> Re-process {formatNumber(count)}
            </Button>
          </>
        )}
      </span>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Re-process {formatNumber(count)} images?</AlertDialogTitle>
            <AlertDialogDescription>
              Each image is downloaded from the vendor again, checked and its optimised copies remade. It runs in the background; large
              batches can take a while. Products keep their current images until each one is done.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={run.isPending} onClick={() => run.mutate()}>
              {run.isPending ? "Starting…" : "Re-process"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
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
    processing_status: url.get("processing"),
    include_inactive: url.get("inactive") === "1",
    limit: productId ? 100 : LIMIT,
    offset: url.getNumber("offset", 0),
  };
  const filterKey = JSON.stringify([filters.product_id, filters.quality_status, filters.processing_status, filters.include_inactive]);
  const [sel, setSel] = useState<Selection & { key: string }>({ ids: new Set(), all: false, key: filterKey });
  // New filters = a different set of images: drop the old selection (derived during render).
  const selection: Selection = sel.key === filterKey ? sel : { ids: new Set(), all: false };
  const setSelection = (s: Selection) => setSel({ ...s, key: filterKey });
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
  const toggle = (id: string) => {
    if (selection.all) return setSelection({ ids: new Set(items.map((x) => x.id).filter((x) => x !== id)), all: false });
    const ids = new Set(selection.ids);
    if (ids.has(id)) ids.delete(id);
    else ids.add(id);
    setSelection({ ids, all: false });
  };
  const isSelected = (id: string) => selection.all || selection.ids.has(id);
  const selecting = selection.all || selection.ids.size > 0;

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
      <div className="mb-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,16rem))_1fr] lg:items-center">
        <SelectFilter
          label="Quality"
          allLabel="Any quality"
          value={filters.quality_status}
          onChange={(quality) => url.set({ quality })}
          options={QUALITY.map((q) => ({ value: q, label: humanize(q) }))}
        />
        <SelectFilter
          label="Processing"
          allLabel="Any state"
          value={filters.processing_status}
          onChange={(processing) => url.set({ processing })}
          options={PROCESSING.map((q) => ({ value: q, label: humanize(q) }))}
        />
        <SelectFilter
          label="Showing"
          allLabel="Active images"
          value={url.get("inactive")}
          onChange={(inactive) => url.set({ inactive })}
          options={[{ value: "1", label: "Include removed images" }]}
        />
        <p className="text-sm text-ink-muted sm:col-span-2 lg:col-span-1 lg:text-right">
          {data ? `${formatNumber(data.total)} images` : "…"}
        </p>
      </div>
      {canManage && items.length > 0 && (
        <BulkBar pageIds={items.map((x) => x.id)} total={data?.total ?? 0} sel={selection} setSel={setSelection} filters={filters} />
      )}
      {error && <QueryError error={error} onRetry={() => refetch()} />}
      {isLoading && <Skeleton className="h-64 w-full" />}
      {data && items.length === 0 && <p className="rounded-lg border border-border bg-background p-8 text-center text-sm text-ink-muted">No images match.</p>}
      <div className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6", isFetching && "opacity-70")}>
        {items.map((img, i) => (
          <div
            key={img.id}
            className={cn(
              "group relative overflow-hidden rounded-xl bg-background ring-1 ring-border transition-shadow",
              isSelected(img.id) && "ring-2 ring-brand",
            )}
          >
            {canManage && (
              <Checkbox
                checked={isSelected(img.id)}
                onCheckedChange={() => toggle(img.id)}
                aria-label="Select image"
                className={cn(
                  "absolute top-2 left-2 z-10 size-5 bg-white shadow-sm transition-opacity",
                  !selecting && !isSelected(img.id) && "opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
                )}
              />
            )}
            <button
              type="button"
              onClick={() => (selecting && canManage ? toggle(img.id) : setOpen(img))}
              className="block w-full"
              aria-label={selecting ? "Select image" : "Open image details"}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- served by the media endpoint */}
              <img src={media(img.id)} alt={img.alt_text ?? ""} loading="lazy" className="aspect-square w-full bg-surface object-contain" />
            </button>
            <div className="flex items-center justify-between gap-1 p-2">
              <span className="flex min-w-0 flex-wrap gap-1">
                <StatusBadge status={img.quality_status} />
                {img.is_primary && <StatusBadge tone="info" label="Main" />}
                {img.duplicate_of_id && <StatusBadge label="Duplicate" />}
                {img.processing_status !== "done" && <StatusBadge tone="neutral" label={humanize(img.processing_status)} />}
              </span>
              {productId && canManage && (
                <span className="flex">
                  <IconButton size="icon-xs" variant="ghost" label="Move earlier" disabled={i === 0 || reorder.isPending} onClick={() => move(i, -1)}>
                    <ArrowUp className="size-3" />
                  </IconButton>
                  <IconButton size="icon-xs" variant="ghost" label="Move later" disabled={i === items.length - 1 || reorder.isPending} onClick={() => move(i, 1)}>
                    <ArrowDown className="size-3" />
                  </IconButton>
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
