"use client";

import { explainImageError, ImageProblems } from "./image-problems";
import { useState } from "react";
import Link from "next/link";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, ImageOff, ListFilter, RefreshCw, Star, X } from "lucide-react";

import { OutlinedInput } from "@/components/shared/outlined-field";
import { SelectFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { ServerFooter } from "@/components/data-table/data-table-pagination";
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
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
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

const LIMIT = 50;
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
          {img.error_message && (
            <p className={cn("rounded-md p-2 text-xs", isEnhanced(img) ? "bg-surface text-ink-muted" : "bg-sale-soft text-sale")}>
              {isEnhanced(img) ? `${img.error_message} (AI upscaled; the vendor's original was too small)` : img.error_message}
            </p>
          )}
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
const FILTER_KEYS = ["quality", "processing", "inactive"] as const;
type FilterKey = (typeof FILTER_KEYS)[number];
type FilterDraft = Partial<Record<FilterKey, string>>;

/** Selected cards, or "every image matching the filters" (can be more than one page). */
type Selection = { ids: Set<string>; all: boolean };
type ReprocessBody = Parameters<typeof reprocessImages>[0];
type ListFilters = {
  product_id?: string;
  quality_status?: string;
  include_inactive: boolean;
  processing_status?: string;
  broken?: boolean;
};
/** Pseudo quality value: every image that needs fixing (same set as the dashboard count). */
const BROKEN = "broken";

/** Same pattern as the table toolbar: a Filters button (with a count) opening a sheet with Apply / Reset. */
function FiltersButton({ values, onApply }: { values: FilterDraft; onApply: (v: FilterDraft) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<FilterDraft>({});
  const active = FILTER_KEYS.filter((k) => values[k]).length;
  const set = (k: FilterKey) => (v: string | undefined) => setDraft((d) => ({ ...d, [k]: v }));
  const apply = (v: FilterDraft) => {
    onApply(v);
    setOpen(false);
  };
  return (
    <>
      <IconButton
        variant="outline"
        size="icon"
        className="relative size-9 rounded-lg"
        label="Filters"
        onClick={() => {
          setDraft({ ...values });
          setOpen(true);
        }}
      >
        <ListFilter />
        {active > 0 && (
          <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-brand text-[10px] font-semibold text-white">
            {active}
          </span>
        )}
      </IconButton>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="gap-0 sm:max-w-md">
          <SheetHeader className="border-b border-border">
            <SheetTitle>Filters</SheetTitle>
            <SheetDescription>Narrow the images shown.</SheetDescription>
          </SheetHeader>
          <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
            <SelectFilter
              label="Quality"
              allLabel="Any quality"
              value={draft.quality}
              onChange={set("quality")}
              options={[
                { value: BROKEN, label: "Broken (needs fixing)" },
                ...QUALITY.map((q) => ({ value: q, label: humanize(q) })),
              ]}
            />
            <SelectFilter
              label="Processing"
              allLabel="Any state"
              value={draft.processing}
              onChange={set("processing")}
              options={PROCESSING.map((q) => ({ value: q, label: humanize(q) }))}
            />
            <SelectFilter
              label="Showing"
              allLabel="Active images"
              value={draft.inactive}
              onChange={set("inactive")}
              options={[{ value: "1", label: "Include removed images" }]}
            />
          </div>
          <SheetFooter className="mt-auto flex-row items-center justify-between gap-2 border-t border-border sm:flex-row">
            <Button type="button" variant="ghost" onClick={() => apply({})}>
              Reset filters
            </Button>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="button" onClick={() => apply(draft)}>
                Apply
              </Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  );
}

/** Shown while images are selected (same look as the Products bulk bar). */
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
  filters: ListFilters;
}) {
  const qc = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const pageAll = pageIds.length > 0 && pageIds.every((id) => sel.ids.has(id));
  const count = sel.all ? total : sel.ids.size;
  const clear = () => setSel({ ids: new Set(), all: false });
  const run = useMutation({
    mutationFn: () =>
      reprocessImages(
        sel.all
          ? {
              all_matching: true,
              include_inactive: filters.include_inactive,
              product_id: filters.product_id || null,
              quality_status: (filters.quality_status || null) as ReprocessBody["quality_status"],
              broken: !!filters.broken,
              processing_status: (filters.processing_status || null) as ReprocessBody["processing_status"],
            }
          : { all_matching: false, include_inactive: false, broken: false, image_ids: [...sel.ids] },
      ),
    onSuccess: ({ queued }) => {
      setConfirming(false);
      clear();
      qc.invalidateQueries({ queryKey: ["catalog", "images"] });
      toast.add({ title: `Re-processing ${formatNumber(queued)} image(s)`, description: "They're downloaded and checked again in the background.", type: "success" });
    },
    onError: (e) => {
      setConfirming(false);
      toast.add({ title: "Couldn't start re-processing", description: toApiError(e).display, type: "error" });
    },
  });

  return (
    <div className="mb-3 flex flex-col gap-2 rounded-lg border border-primary/30 bg-sidebar-accent/40 p-3 sm:flex-row sm:flex-wrap sm:items-center">
      <p className="text-sm font-medium">
        {sel.all ? `All ${formatNumber(total)} matching images selected` : `${formatNumber(count)} selected`}
      </p>
      {pageAll && !sel.all && total > pageIds.length && (
        <Button variant="link" className="h-auto p-0" onClick={() => setSel({ ids: new Set(), all: true })}>
          Select all {formatNumber(total)} matching
        </Button>
      )}
      <span className="flex gap-2 sm:ml-auto">
        <Button disabled={run.isPending} onClick={() => (count > 1 ? setConfirming(true) : run.mutate())}>
          <RefreshCw /> Re-process
        </Button>
        <Button variant="ghost" onClick={clear}>
          Clear selection
        </Button>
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

/** Made bigger by the AI upscaler (the vendor's photo was below the size floor). */
const isEnhanced = (img: AdminImage) => !!img.error_message?.startsWith("enhanced 2x");

/** Square preview; a broken or missing file shows an explicit "can't load" state instead of a blank box. */
function Preview({ img }: { img: AdminImage }) {
  const [broken, setBroken] = useState(false);
  if (broken)
    return (
      <div className="flex aspect-square w-full flex-col items-center justify-center gap-1.5 bg-surface p-3 text-center text-ink-muted">
        <ImageOff className="size-6" />
        <span className="line-clamp-2 text-xs">{img.error_message || "Couldn't load image"}</span>
      </div>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element -- served by the media endpoint
    <img src={media(img.id)} alt={img.alt_text ?? ""} loading="lazy" onError={() => setBroken(true)} className="aspect-square w-full bg-surface object-contain" />
  );
}

const GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6";

export function ImagesView() {
  const url = useUrlState();
  const qc = useQueryClient();
  const canManage = useCan("images:manage");
  const [open, setOpen] = useState<AdminImage | null>(null);
  const productId = url.get("product");
  const filters = {
    product_id: productId,
    quality_status: url.get("quality") === BROKEN ? undefined : url.get("quality"),
    broken: url.get("quality") === BROKEN || undefined,
    processing_status: url.get("processing"),
    include_inactive: url.get("inactive") === "1",
    limit: productId ? 100 : url.getLimit(LIMIT),
    offset: url.getNumber("offset", 0),
  };
  const filterKey = JSON.stringify([
    filters.product_id,
    filters.quality_status,
    filters.broken,
    filters.processing_status,
    filters.include_inactive,
  ]);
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
  const pageIds = items.map((x) => x.id);
  const move = (i: number, dir: -1 | 1) => {
    const ids = [...pageIds];
    [ids[i], ids[i + dir]] = [ids[i + dir], ids[i]];
    reorder.mutate(ids);
  };
  const toggle = (id: string) => {
    if (selection.all) return setSelection({ ids: new Set(pageIds.filter((x) => x !== id)), all: false });
    const ids = new Set(selection.ids);
    if (ids.has(id)) ids.delete(id);
    else ids.add(id);
    setSelection({ ids, all: false });
  };
  const isSelected = (id: string) => selection.all || selection.ids.has(id);
  const selecting = selection.all || selection.ids.size > 0;
  const pageAll = pageIds.length > 0 && pageIds.every((id) => isSelected(id));
  const pageSome = !pageAll && pageIds.some((id) => isSelected(id));
  const filterValues: FilterDraft = { quality: url.get("quality"), processing: filters.processing_status, inactive: url.get("inactive") };

  return (
    <div>
      <PageHeader
        title="Images"
        description={
          productId
            ? "This product's images, in display order. The first good image is shown in listings."
            : "Product images: quality checks, optimised copies, problems to fix. Tick images to re-process them."
        }
        actions={
          productId && (
            <Button variant="outline" onClick={() => url.set({ product: undefined })}>
              <X className="size-4" /> All images
            </Button>
          )
        }
      />
      {canManage && selecting && <BulkBar pageIds={pageIds} total={data?.total ?? 0} sel={selection} setSel={setSelection} filters={filters} />}
      <div className="overflow-hidden rounded-lg border border-border bg-background">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          {canManage && items.length > 0 ? (
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <Checkbox
                checked={pageAll}
                indeterminate={pageSome}
                onCheckedChange={(on) => setSelection({ ids: on ? new Set(pageIds) : new Set(), all: false })}
                aria-label="Select every image on this page"
              />
              Select page
            </label>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-1.5">
            <IconButton variant="outline" size="icon" className="size-9 rounded-lg" label="Refresh" disabled={isFetching} onClick={() => refetch()}>
              <RefreshCw className={cn(isFetching && "animate-spin")} />
            </IconButton>
            <FiltersButton values={filterValues} onApply={(v) => url.set({ quality: v.quality, processing: v.processing, inactive: v.inactive })} />
          </div>
        </div>
        <div className="p-4">
          {(filters.broken || ["inaccessible", "invalid", "processing_failed"].includes(filters.quality_status ?? "")) && <ImageProblems />}
          {error ? (
            <QueryError error={error} onRetry={() => refetch()} />
          ) : isLoading ? (
            <div className={GRID}>
              {Array.from({ length: 12 }).map((_, i) => (
                <Skeleton key={i} className="aspect-square w-full rounded-lg" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink-muted">No images match.</p>
          ) : (
            <ul className={cn(GRID, isFetching && "opacity-60")}>
              {items.map((img, i) => {
                const on = isSelected(img.id);
                return (
                  <li
                    key={img.id}
                    className={cn(
                      "group relative overflow-hidden rounded-lg border border-border bg-background transition-colors hover:border-ink-muted/40",
                      on && "border-primary bg-sidebar-accent/50 ring-1 ring-primary hover:border-primary",
                    )}
                  >
                    {canManage && (
                      <Checkbox
                        checked={on}
                        onCheckedChange={() => toggle(img.id)}
                        aria-label="Select image"
                        className="absolute top-2 left-2 z-10 bg-background shadow-sm"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => (selecting && canManage ? toggle(img.id) : setOpen(img))}
                      className="block w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
                      aria-label={selecting && canManage ? "Select image" : "Open image details"}
                    >
                      <Preview img={img} />
                    </button>
                    <div className="space-y-1 border-t border-border p-2">
                      {img.error_message && !isEnhanced(img) && img.quality_status !== "approved" && (
                        <p className="line-clamp-2 text-[11px] leading-tight text-sale" title={img.error_message}>
                          {explainImageError(img.error_message).title}
                        </p>
                      )}
                      <div className="flex items-center justify-between gap-1">
                        <span className="flex min-w-0 flex-wrap gap-1">
                          <StatusBadge status={img.quality_status} />
                          {img.is_primary && <StatusBadge tone="info" label="Main" />}
                          {isEnhanced(img) && <StatusBadge tone="info" label="Enhanced 2x" />}
                          {img.duplicate_of_id && <StatusBadge label="Duplicate" />}
                          {img.processing_status !== "done" && <StatusBadge tone="neutral" label={humanize(img.processing_status)} />}
                        </span>
                        {productId && canManage && (
                          <span className="flex shrink-0">
                            <IconButton size="icon-xs" variant="ghost" label="Move earlier" disabled={i === 0 || reorder.isPending} onClick={() => move(i, -1)}>
                              <ArrowUp className="size-3" />
                            </IconButton>
                            <IconButton size="icon-xs" variant="ghost" label="Move later" disabled={i === items.length - 1 || reorder.isPending} onClick={() => move(i, 1)}>
                              <ArrowDown className="size-3" />
                            </IconButton>
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-ink-muted">
                        {img.original_width ? `${img.original_width} × ${img.original_height}` : "Size unknown"}
                        {img.original_format && ` · ${img.original_format.toUpperCase()}`}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        {!productId && (
          <ServerFooter
            unit="images"
            total={data?.total}
            limit={filters.limit}
            offset={filters.offset}
            onOffset={(offset) => url.set({ offset }, { resetOffset: false })}
            onLimit={(limit) => url.set({ limit })}
          />
        )}
      </div>
      {open && <ImageSheet img={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
