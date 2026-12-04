"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Eye, EyeOff, Images, Lock, LockOpen } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { ServerTable, type Column } from "@/components/shared/server-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { portalHref } from "@/config/routes";
import { useCan } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { formatDateTime, formatPrice, humanize } from "@/lib/format";
import { mediaSrc } from "@/lib/media";
import { queryKeys } from "@/lib/query-keys";
import {
  getProduct,
  listBrands,
  listCategories,
  updateProduct,
  type AdminProductDetail,
  type Offer,
  type ProductUpdate,
} from "@/services/catalog.service";

import { OfferHistorySheet } from "./offer-history-sheet";

const FIELD_LABEL: Record<string, string> = {
  title: "Title",
  description: "Description",
  brand_id: "Brand",
  category_id: "Category",
  attributes: "Attributes",
  specifications: "Specifications",
  weight_grams: "Weight",
};

/** "Fashion › Watches" (names, not slugs), sorted like a tree. */
function categoryOptions(items: { id: string; name: string; parent_id: string | null }[]) {
  const byId = new Map(items.map((c) => [c.id, c]));
  const label = (id: string): string => {
    const c = byId.get(id)!;
    return c.parent_id && byId.has(c.parent_id) ? `${label(c.parent_id)} › ${c.name}` : c.name;
  };
  return items.map((c) => ({ id: c.id, label: label(c.id) })).sort((a, b) => a.label.localeCompare(b.label));
}

const selectClass = "h-9 w-full rounded-lg border border-border bg-background px-3 text-sm";

function useSave(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ProductUpdate) => updateProduct(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.catalog.product(id) });
      qc.invalidateQueries({ queryKey: ["catalog", "products"] });
      toast.add({ title: "Product saved", type: "success" });
    },
    onError: (e) => toast.add({ title: "Couldn't save", description: toApiError(e).fields[0]?.message ?? toApiError(e).display, type: "error" }),
  });
}

function EditCard({ p }: { p: AdminProductDetail }) {
  const canManage = useCan("catalog:manage");
  const save = useSave(p.id);
  const brands = useQuery({ queryKey: queryKeys.catalog.brands(), queryFn: listBrands, staleTime: 10 * 60_000 });
  const categories = useQuery({ queryKey: queryKeys.catalog.categories(), queryFn: listCategories, staleTime: 10 * 60_000 });

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body: ProductUpdate = {};
    const title = String(f.get("title")).trim();
    const description = String(f.get("description")).trim();
    const brand = String(f.get("brand_id")) || null;
    const category = String(f.get("category_id")) || null;
    const weight = String(f.get("weight_grams")) === "" ? null : Number(f.get("weight_grams"));
    if (title !== p.title) body.title = title;
    if (description !== (p.description ?? "")) body.description = description || null;
    if (brand !== (p.brand?.id ?? null)) body.brand_id = brand;
    if (category !== (p.category?.id ?? null)) body.category_id = category;
    if (weight !== p.weight_grams) body.weight_grams = weight;
    if (Object.keys(body).length === 0) return toast.add({ title: "Nothing changed", type: "info" });
    save.mutate(body);
  }

  return (
    <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
      <CardHeader>
        <CardTitle className="text-base">Content</CardTitle>
        <CardDescription>Fields you edit are locked: vendor syncs won&apos;t overwrite them until you unlock them.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {p.locked_fields.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg bg-surface p-2 text-sm">
            <Lock className="size-3.5 text-ink-muted" />
            {p.locked_fields.map((f) => (
              <span key={f} className="inline-flex items-center gap-1 rounded-full bg-background px-2 py-0.5 text-xs ring-1 ring-border">
                {FIELD_LABEL[f] ?? humanize(f)}
                {canManage && (
                  <button
                    type="button"
                    aria-label={`Unlock ${f}`}
                    title="Unlock: next sync takes the vendor's value again"
                    onClick={() => save.mutate({ unlock_fields: [f] })}
                    className="text-ink-muted hover:text-brand"
                  >
                    <LockOpen className="size-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
        )}
        <form key={p.updated_at} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
          <fieldset disabled={!canManage} className="contents">
            <div className="grid gap-1.5 sm:col-span-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" name="title" defaultValue={p.title} required maxLength={300} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="brand_id">Brand</Label>
              <select id="brand_id" name="brand_id" defaultValue={p.brand?.id ?? ""} className={selectClass}>
                <option value="">No brand</option>
                {brands.data?.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="category_id">Category</Label>
              <select id="category_id" name="category_id" defaultValue={p.category?.id ?? ""} className={selectClass}>
                <option value="">No category</option>
                {categoryOptions(categories.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="weight_grams">Weight (grams)</Label>
              <Input id="weight_grams" name="weight_grams" type="number" min={0} defaultValue={p.weight_grams ?? ""} />
            </div>
            <div className="grid gap-1.5 sm:col-span-2">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" name="description" defaultValue={p.description ?? ""} rows={5} />
            </div>
            {canManage && (
              <div>
                <Button type="submit" disabled={save.isPending}>
                  Save content
                </Button>
              </div>
            )}
          </fieldset>
        </form>
      </CardContent>
    </Card>
  );
}

function KeyValues({ title, data }: { title: string; data: Record<string, unknown> }) {
  const entries = Object.entries(data ?? {});
  if (!entries.length) return null;
  return (
    <div>
      <p className="mb-1 text-xs font-semibold tracking-wide text-ink-muted uppercase">{title}</p>
      {entries.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 border-b border-border py-1.5 text-sm">
          <span className="text-ink-muted">{k}</span>
          <span className="text-right">{String(v)}</span>
        </div>
      ))}
    </div>
  );
}

export function ProductDetail({ id }: { id: string }) {
  const canManage = useCan("catalog:manage");
  const save = useSave(id);
  const [offer, setOffer] = useState<Offer | null>(null);
  const { data: p, isLoading, error, refetch } = useQuery({ queryKey: queryKeys.catalog.product(id), queryFn: () => getProduct(id) });

  const back = (
    <Link href={portalHref("/catalog/products")} className="mb-3 inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ink">
      <ArrowLeft className="size-4" /> Products
    </Link>
  );
  if (error) return <div>{back}<QueryError error={error} onRetry={() => refetch()} /></div>;
  if (isLoading || !p) return <div className="space-y-4">{back}<Skeleton className="h-10 w-96" /><Skeleton className="h-72 w-full" /></div>;

  const variantName = new Map(p.variants.map((v) => [v.id, v.title || Object.values(v.options ?? {}).join(" / ") || v.sku || "Default"]));
  const offerColumns: Column<Offer>[] = [
    { key: "vendor", header: "Vendor", cell: (o) => <Link href={`${portalHref("/providers")}/${o.provider.id}`} onClick={(e) => e.stopPropagation()} className="hover:text-brand">{o.provider.name}</Link> },
    { key: "store", header: "Store", cell: (o) => o.store?.name ?? "—" },
    { key: "variant", header: "Variant", cell: (o) => variantName.get(o.variant_id) ?? "—" },
    {
      key: "price",
      header: "Price",
      align: "right",
      cell: (o) => (
        <span>
          {formatPrice(o.price)}
          {o.compare_at_price && <span className="ml-1 text-xs text-ink-muted line-through">{formatPrice(o.compare_at_price)}</span>}
        </span>
      ),
    },
    { key: "stock", header: "Stock", cell: (o) => <StatusBadge status={o.stock_status} /> },
    { key: "active", header: "Selling", cell: (o) => <StatusBadge tone={o.is_active ? "success" : "neutral"} label={o.is_active ? "Yes" : "No"} /> },
    { key: "updated", header: "Price updated", cell: (o) => <span className="text-ink-muted">{formatDateTime(o.price_updated_at)}</span> },
  ];
  const hidden = p.status === "hidden";

  return (
    <div className="space-y-6">
      <div>
        {back}
        <PageHeader
          className="mb-0"
          title={<span className="line-clamp-2">{p.title}</span>}
          description={
            <span className="flex flex-wrap items-center gap-2">
              <StatusBadge status={p.status} />
              {p.in_stock ? <StatusBadge tone="success" label="In stock" /> : <StatusBadge label="Out of stock" />}
              <span>
                {p.offer_count} vendor offer{p.offer_count === 1 ? "" : "s"} · from {formatPrice(p.min_price)} · rating {p.rating_avg.toFixed(1)} ({p.review_count})
              </span>
            </span>
          }
          actions={
            <>
              <Button variant="outline" nativeButton={false} render={<Link href={`${portalHref("/catalog/images")}?product=${p.id}`} />}>
                <Images className="size-4" /> Images
              </Button>
              {canManage && p.status !== "merged" && (
                <Button variant={hidden ? "default" : "outline"} onClick={() => save.mutate({ hidden: !hidden })} disabled={save.isPending}>
                  {hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />} {hidden ? "Show on site" : "Hide from site"}
                </Button>
              )}
            </>
          }
        />
      </div>

      {p.images.length > 0 && (
        <div className="flex gap-3 overflow-x-auto pb-1">
          {p.images.map((img) => (
            // eslint-disable-next-line @next/next/no-img-element -- media endpoint serves optimised images
            <img
              key={img.id}
              src={mediaSrc(img.urls.medium ?? Object.values(img.urls)[0])}
              alt={img.alt ?? ""}
              className="size-40 shrink-0 rounded-xl bg-surface object-cover ring-1 ring-border"
            />
          ))}
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <EditCard p={p} />
        <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
          <CardHeader>
            <CardTitle className="text-base">Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <KeyValues title="Attributes" data={p.attributes} />
            <KeyValues title="Specifications" data={p.specifications} />
            <div className="text-xs text-ink-muted">
              <p>Created {formatDateTime(p.created_at)}</p>
              <p>Updated {formatDateTime(p.updated_at)}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="mb-1 text-base font-semibold">Vendor offers</h2>
        <p className="mb-3 text-sm text-ink-muted">Click an offer for its price and stock history.</p>
        <ServerTable columns={offerColumns} rows={p.offers} rowKey={(o) => o.id} onRowClick={setOffer} empty="No offers." />
      </div>
      <OfferHistorySheet offer={offer} onOpenChange={(o) => !o && setOffer(null)} />
    </div>
  );
}
