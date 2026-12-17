"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2, X } from "lucide-react";

import { FloatingDateTime } from "@/components/shared/floating-date-time";
import { FloatingSelect } from "@/components/shared/floating-select";
import { IconButton } from "@/components/shared/icon-button";
import { OutlinedInput } from "@/components/shared/outlined-field";
import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { Segmented } from "@/components/shared/segmented";
import { StatusBadge, type Tone } from "@/components/shared/status-badge";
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { useCan } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { formatDateTime } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { listCategories, listProducts, listStores } from "@/services/catalog.service";
import {
  createPromotion,
  deletePromotion,
  listPromotions,
  previewPromotion,
  STRENGTHS,
  updatePromotion,
  type Promotion,
  type PromotionStrength,
} from "@/services/promotions.service";

const STATE: Record<Promotion["state"], { label: string; tone: Tone }> = {
  live: { label: "Live", tone: "success" },
  scheduled: { label: "Scheduled", tone: "info" },
  ended: { label: "Ended", tone: "neutral" },
  off: { label: "Off", tone: "neutral" },
};

function errorText(e: unknown) {
  const err = toApiError(e);
  return err.fields[0]?.message ?? err.display;
}

function fromLocalInput(v: FormDataEntryValue | null) {
  const s = String(v ?? "");
  return s ? new Date(s).toISOString() : null;
}

/** Seasonal promotions: lift chosen stores / categories / keywords up the search and browse rankings. */
export function PromotionsView() {
  const qc = useQueryClient();
  const canManage = useCan("catalog:manage");
  const [editing, setEditing] = useState<Promotion | "new" | null>(null);
  const [removing, setRemoving] = useState<Promotion | null>(null);
  const list = useQuery({
    queryKey: queryKeys.ranking.promotions(),
    queryFn: listPromotions,
  });
  const refresh = () => qc.invalidateQueries({ queryKey: queryKeys.ranking.promotions() });

  const toggle = useMutation({
    mutationFn: (p: Promotion) => updatePromotion(p.id, { is_active: !p.is_active }),
    onSuccess: refresh,
    onError: (e) =>
      toast.add({
        title: "Couldn't update",
        description: errorText(e),
        type: "error",
      }),
  });
  const remove = useMutation({
    mutationFn: (p: Promotion) => deletePromotion(p.id),
    onSuccess: () => {
      refresh();
      setRemoving(null);
      toast.add({ title: "Promotion deleted", type: "success" });
    },
    onError: (e) =>
      toast.add({
        title: "Couldn't delete",
        description: errorText(e),
        type: "error",
      }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Promotions"
        description="Lift a store, category, keyword or product up the rankings for a season, e.g. Ramadan. Only products that match what the customer searched move up."
        actions={
          canManage && (
            <Button onClick={() => setEditing("new")}>
              <Plus className="size-4" /> New promotion
            </Button>
          )
        }
      />
      {list.error && <QueryError error={list.error} onRetry={() => list.refetch()} />}
      {list.isLoading && <Skeleton className="h-48 w-full" />}
      {list.data?.length === 0 && (
        <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
          <CardContent className="py-12">
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No promotions yet</EmptyTitle>
                <EmptyDescription>
                  Create one to put a store&apos;s products first, for example Islamic caps and prayer mats in Ramadan.
                </EmptyDescription>
              </EmptyHeader>
              {canManage && (
                <Button onClick={() => setEditing("new")}>
                  <Plus className="size-4" /> New promotion
                </Button>
              )}
            </Empty>
          </CardContent>
        </Card>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {list.data?.map((p) => (
          <Card key={p.id} className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
            <CardHeader className="flex flex-row items-start justify-between gap-2">
              <div className="min-w-0">
                <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                  {p.name}
                  <StatusBadge tone={STATE[p.state].tone} label={STATE[p.state].label} />
                </CardTitle>
                <CardDescription>
                  {STRENGTHS.find((s) => s.value === p.strength)?.label} boost
                  {p.show_on_home && " · Home page shelf"}
                  {(p.starts_at || p.ends_at) &&
                    ` · ${p.starts_at ? formatDateTime(p.starts_at) : "Now"} → ${p.ends_at ? formatDateTime(p.ends_at) : "no end date"}`}
                </CardDescription>
              </div>
              {canManage && (
                <div className="flex shrink-0 items-center gap-1">
                  <Switch checked={p.is_active} onCheckedChange={() => toggle.mutate(p)} aria-label={`${p.name} active`} />
                  <IconButton size="icon-sm" variant="ghost" label={`Edit ${p.name}`} onClick={() => setEditing(p)}>
                    <Pencil className="size-4" />
                  </IconButton>
                  <IconButton size="icon-sm" variant="ghost" label={`Delete ${p.name}`} onClick={() => setRemoving(p)}>
                    <Trash2 className="size-4" />
                  </IconButton>
                </div>
              )}
            </CardHeader>
            <CardContent className="grid gap-2 text-sm">
              {p.stores.length > 0 && <Targets label="Stores" items={p.stores} />}
              {p.categories.length > 0 && (
                <Targets label="Categories" items={p.categories.map((c) => c.split("/").join(" › "))} />
              )}
              {p.keywords.length > 0 && <Targets label="Keywords" items={p.keywords} />}
              {p.products.length > 0 && (
                <Targets label="Products" items={p.products.map((id) => p.product_names?.[id] ?? "Product")} />
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {editing && (
        <PromotionDialog
          promotion={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            refresh();
            setEditing(null);
          }}
        />
      )}
      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{removing?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>Rankings go back to normal straight away. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => removing && remove.mutate(removing)}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Targets({ label, items }: { label: string; items: string[] }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="w-20 shrink-0 text-xs text-ink-muted">{label}</span>
      {items.slice(0, 6).map((v) => (
        <span key={v} className="max-w-56 truncate rounded-full bg-surface px-2.5 py-0.5 text-xs text-ink ring-1 ring-border">
          {v}
        </span>
      ))}
      {items.length > 6 && <span className="text-xs text-ink-muted">+{items.length - 6} more</span>}
    </div>
  );
}

function Chips({ items, label, onRemove }: { items: string[]; label: (v: string) => string; onRemove: (v: string) => void }) {
  if (items.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((v) => (
        <span
          key={v}
          className="inline-flex max-w-full items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-xs text-ink ring-1 ring-border"
        >
          <span className="truncate">{label(v)}</span>
          <button
            type="button"
            aria-label={`Remove ${label(v)}`}
            onClick={() => onRemove(v)}
            className="text-ink-muted hover:text-ink"
          >
            <X className="size-3" />
          </button>
        </span>
      ))}
    </div>
  );
}

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3 rounded-xl bg-surface/50 p-4 ring-1 ring-border/60">
      <div>
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        {hint && <p className="text-xs text-ink-muted">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

/** Type a word, press Enter (or comma) to add it. */
function KeywordInput({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [text, setText] = useState("");
  const add = () => {
    const words = text
      .split(",")
      .map((w) => w.trim())
      .filter(Boolean);
    if (words.length) onChange([...new Set([...value, ...words])]);
    setText("");
  };
  return (
    <div className="grid gap-2">
      <OutlinedInput
        label="Add a keyword, press Enter"
        id="p-keyword"
        name="keyword_text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            add();
          }
        }}
        onBlur={add}
      />
      <Chips items={value} label={(v) => v} onRemove={(v) => onChange(value.filter((k) => k !== v))} />
    </div>
  );
}

function ProductPicker({ onPick }: { onPick: (id: string, title: string) => void }) {
  const [text, setText] = useState("");
  const q = useDebounced(text.trim(), 250);
  const res = useQuery({
    queryKey: ["promo", "product-search", q],
    queryFn: () => listProducts({ q, limit: 6, offset: 0 }),
    enabled: q.length >= 2,
  });
  return (
    <div className="grid gap-2">
      <OutlinedInput
        label="Find a product by name"
        id="p-product"
        name="product_text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
      />
      {q.length >= 2 && (
        <ul className="grid gap-1 rounded-lg bg-surface/60 p-1">
          {res.data?.items.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => {
                  onPick(p.id, p.title);
                  setText("");
                }}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-card"
              >
                <Plus className="size-3.5 shrink-0 text-brand" />
                <span className="truncate">{p.title}</span>
              </button>
            </li>
          ))}
          {res.data && res.data.items.length === 0 && <li className="px-2 py-1.5 text-sm text-ink-muted">No products found.</li>}
        </ul>
      )}
    </div>
  );
}

function PromotionDialog({
  promotion,
  onClose,
  onSaved,
}: {
  promotion: Promotion | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(promotion?.name ?? "");
  const [strength, setStrength] = useState<PromotionStrength>(promotion?.strength ?? "medium");
  const [stores, setStores] = useState<string[]>(promotion?.stores ?? []);
  const [categories, setCategories] = useState<string[]>(promotion?.categories ?? []);
  const [keywords, setKeywords] = useState<string[]>(promotion?.keywords ?? []);
  const [products, setProducts] = useState<string[]>(promotion?.products ?? []);
  const [productNames, setProductNames] = useState<Record<string, string>>(promotion?.product_names ?? {});
  const [active, setActive] = useState(promotion?.is_active ?? true);
  const [home, setHome] = useState(promotion?.show_on_home ?? false);
  const storeList = useQuery({
    queryKey: ["promo", "stores"],
    queryFn: () => listStores({ limit: 200, offset: 0 }),
  });
  const categoryList = useQuery({
    queryKey: queryKeys.catalog.categories(),
    queryFn: listCategories,
  });
  const storeName = (slug: string) => storeList.data?.items.find((s) => s.slug === slug)?.name ?? slug;
  const hasTarget = stores.length + categories.length + keywords.length + products.length > 0;

  // Live preview: how many products this setup lifts right now.
  const rule = useDebounced({ stores, categories, keywords, products }, 400);
  const preview = useQuery({
    queryKey: ["promo", "preview", rule],
    queryFn: () =>
      previewPromotion({
        name: "preview",
        strength: "medium",
        is_active: true,
        show_on_home: false,
        home_limit: 10,
        ...rule,
      }),
    enabled: hasTarget,
  });

  const save = useMutation({
    mutationFn: (f: FormData) => {
      const body = {
        name: name.trim(),
        strength,
        stores,
        categories,
        keywords,
        products,
        is_active: active,
        starts_at: fromLocalInput(f.get("starts_at")),
        ends_at: fromLocalInput(f.get("ends_at")),
        show_on_home: home,
        home_title: String(f.get("home_title") ?? "").trim() || null,
        home_limit: Number(f.get("home_limit") || 10),
      };
      return promotion ? updatePromotion(promotion.id, body) : createPromotion(body);
    },
    onSuccess: () => {
      toast.add({
        title: "Promotion saved",
        description: "Search order updates within a minute.",
        type: "success",
      });
      onSaved();
    },
    onError: (e) =>
      toast.add({
        title: "Couldn't save",
        description: errorText(e),
        type: "error",
      }),
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{promotion ? `Edit “${promotion.name}”` : "New promotion"}</DialogTitle>
          <DialogDescription>
            Choose what to lift. Everything you add counts: a store, a category, a keyword or a single product. Keywords narrow
            the stores and categories (store + “cap” lifts only that store&apos;s caps).
          </DialogDescription>
        </DialogHeader>
        <form
          id="promo-form"
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(new FormData(e.currentTarget));
          }}
        >
          <OutlinedInput
            label="Name"
            id="p-name"
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={100}
            placeholder="Ramadan 2027"
          />

          <Section title="What to lift" hint="Add one or more. Leave the rest empty.">
            <div className="grid gap-2">
              <FloatingSelect
                label="Stores"
                name="store_pick"
                value=""
                isSearchable
                onChange={(v) => v && setStores((s) => (s.includes(v) ? s : [...s, v]))}
                options={(storeList.data?.items ?? []).map((s) => ({
                  value: s.slug,
                  label: s.name,
                }))}
                placeholder="Search stores…"
              />
              <Chips items={stores} label={storeName} onRemove={(v) => setStores((s) => s.filter((x) => x !== v))} />
            </div>
            <div className="grid gap-2">
              <FloatingSelect
                label="Categories"
                name="category_pick"
                value=""
                isSearchable
                onChange={(v) => v && setCategories((c) => (c.includes(v) ? c : [...c, v]))}
                options={(categoryList.data ?? []).map((c) => ({
                  value: c.path,
                  label: c.path.split("/").join(" › "),
                }))}
                placeholder="Search categories…"
              />
              <Chips
                items={categories}
                label={(v) => v.split("/").join(" › ")}
                onRemove={(v) => setCategories((c) => c.filter((x) => x !== v))}
              />
            </div>
            <KeywordInput value={keywords} onChange={setKeywords} />
            <div className="grid gap-2">
              <ProductPicker
                onPick={(id, title) => {
                  setProducts((p) => (p.includes(id) ? p : [...p, id]));
                  setProductNames((n) => ({ ...n, [id]: title }));
                }}
              />
              <Chips
                items={products}
                label={(id) => productNames[id] ?? "Product"}
                onRemove={(v) => setProducts((p) => p.filter((x) => x !== v))}
              />
            </div>
          </Section>

          <div className="rounded-xl bg-brand/5 p-4 ring-1 ring-brand/15">
            {!hasTarget && (
              <p className="text-sm text-ink-muted">Add a store, category, keyword or product to see what this lifts.</p>
            )}
            {hasTarget && preview.isLoading && <Skeleton className="h-12 w-full" />}
            {hasTarget && preview.data && (
              <div className="grid gap-1.5">
                <p className="text-sm font-medium text-ink">
                  Lifts {preview.data.count} in-stock product
                  {preview.data.count === 1 ? "" : "s"} right now
                </p>
                {preview.data.count === 0 ? (
                  <p className="text-xs text-ink-muted">
                    Nothing matches yet. Check the spelling of the keywords, or add a store or category.
                  </p>
                ) : (
                  <p className="line-clamp-3 text-xs text-ink-muted">e.g. {preview.data.sample.join(" · ")}</p>
                )}
              </div>
            )}
          </div>

          <Section title="How strongly" hint={STRENGTHS.find((s) => s.value === strength)?.hint}>
            <Segmented
              label="Strength"
              value={strength}
              onChange={setStrength}
              options={STRENGTHS.map((s) => ({
                value: s.value,
                label: s.label,
              }))}
            />
          </Section>

          <Section title="When" hint="Leave empty to run until you turn it off.">
            <div className="grid gap-4 sm:grid-cols-2">
              <FloatingDateTime label="Starts (optional)" name="starts_at" defaultValue={promotion?.starts_at} />
              <FloatingDateTime label="Ends (optional)" name="ends_at" defaultValue={promotion?.ends_at} defaultTime="23:59" />
            </div>
          </Section>

          <Section title="Home page shelf" hint="A row of these products near the top of the home page.">
            <div className="flex items-center gap-2">
              <Switch id="p-home" checked={home} onCheckedChange={setHome} />
              <Label htmlFor="p-home">Show a shelf on the home page</Label>
            </div>
            {home && (
              <div className="grid gap-4 sm:grid-cols-2">
                <OutlinedInput
                  label="Shelf title"
                  id="p-title"
                  name="home_title"
                  defaultValue={promotion?.home_title ?? ""}
                  maxLength={80}
                  placeholder="Ramadan Special"
                />
                <OutlinedInput
                  label="Products on shelf"
                  id="p-limit"
                  name="home_limit"
                  type="number"
                  min={4}
                  max={20}
                  defaultValue={promotion?.home_limit ?? 10}
                />
              </div>
            )}
          </Section>

          <div className="flex items-center gap-2">
            <Switch id="p-active" checked={active} onCheckedChange={setActive} />
            <Label htmlFor="p-active">Active</Label>
          </div>
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="promo-form" disabled={save.isPending || !hasTarget || !name.trim()}>
            Save promotion
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
