"use client";

import { useState } from "react";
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
import { listCategories, listStores } from "@/services/catalog.service";
import {
  createPromotion,
  deletePromotion,
  listPromotions,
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
  const list = useQuery({ queryKey: queryKeys.ranking.promotions(), queryFn: listPromotions });
  const refresh = () => qc.invalidateQueries({ queryKey: queryKeys.ranking.promotions() });

  const toggle = useMutation({
    mutationFn: (p: Promotion) => updatePromotion(p.id, { is_active: !p.is_active }),
    onSuccess: refresh,
    onError: (e) => toast.add({ title: "Couldn't update", description: errorText(e), type: "error" }),
  });
  const remove = useMutation({
    mutationFn: (p: Promotion) => deletePromotion(p.id),
    onSuccess: () => {
      refresh();
      setRemoving(null);
      toast.add({ title: "Promotion deleted", type: "success" });
    },
    onError: (e) => toast.add({ title: "Couldn't delete", description: errorText(e), type: "error" }),
  });

  return (
    <div>
      <PageHeader
        title="Promotions"
        description="Lift a store, category or keyword up the rankings for a season, e.g. Ramadan. Only products that match what the customer searched move up."
        actions={
          canManage && (
            <Button onClick={() => setEditing("new")}>
              <Plus className="size-4" /> New promotion
            </Button>
          )
        }
      />
      {list.error && <QueryError error={list.error} />}
      {list.isLoading && <Skeleton className="h-40 w-full" />}
      {list.data?.length === 0 && (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No promotions yet</EmptyTitle>
            <EmptyDescription>Create one to put a store&apos;s products first, for example Islamic caps and prayer mats in Ramadan.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      <div className="grid gap-3">
        {list.data?.map((p) => (
          <div key={p.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-card p-4">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-medium text-ink">{p.name}</h2>
                <StatusBadge tone={STATE[p.state].tone} label={STATE[p.state].label} />
                <StatusBadge tone="info" label={`${STRENGTHS.find((s) => s.value === p.strength)?.label} boost`} />
                {p.show_on_home && <StatusBadge tone="neutral" label="Home shelf" />}
              </div>
              <p className="text-sm text-ink-muted">
                {[
                  p.stores.length && `Stores: ${p.stores.join(", ")}`,
                  p.categories.length && `Categories: ${p.categories.join(", ")}`,
                  p.keywords.length && `Keywords: ${p.keywords.join(", ")}`,
                ]
                  .filter(Boolean)
                  .join("  ·  ")}
              </p>
              {(p.starts_at || p.ends_at) && (
                <p className="text-xs text-ink-muted">
                  {p.starts_at ? `From ${formatDateTime(p.starts_at)}` : "Now"} → {p.ends_at ? formatDateTime(p.ends_at) : "no end date"}
                </p>
              )}
            </div>
            {canManage && (
              <div className="flex items-center gap-2">
                <Switch checked={p.is_active} onCheckedChange={() => toggle.mutate(p)} aria-label={`${p.name} active`} />
                <IconButton label="Edit" onClick={() => setEditing(p)}>
                  <Pencil className="size-4" />
                </IconButton>
                <IconButton label="Delete" onClick={() => setRemoving(p)}>
                  <Trash2 className="size-4" />
                </IconButton>
              </div>
            )}
          </div>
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

function Chips({ items, label, onRemove }: { items: string[]; label: (v: string) => string; onRemove: (v: string) => void }) {
  if (items.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((v) => (
        <span key={v} className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-xs text-ink ring-1 ring-border">
          {label(v)}
          <button type="button" aria-label={`Remove ${label(v)}`} onClick={() => onRemove(v)} className="text-ink-muted hover:text-ink">
            <X className="size-3" />
          </button>
        </span>
      ))}
    </div>
  );
}

function PromotionDialog({ promotion, onClose, onSaved }: { promotion: Promotion | null; onClose: () => void; onSaved: () => void }) {
  const [strength, setStrength] = useState<PromotionStrength>(promotion?.strength ?? "medium");
  const [stores, setStores] = useState<string[]>(promotion?.stores ?? []);
  const [categories, setCategories] = useState<string[]>(promotion?.categories ?? []);
  const [active, setActive] = useState(promotion?.is_active ?? true);
  const [home, setHome] = useState(promotion?.show_on_home ?? false);
  const storeList = useQuery({ queryKey: ["promo", "stores"], queryFn: () => listStores({ limit: 200, offset: 0 }) });
  const categoryList = useQuery({ queryKey: queryKeys.catalog.categories(), queryFn: listCategories });
  const storeName = (slug: string) => storeList.data?.items.find((s) => s.slug === slug)?.name ?? slug;

  const save = useMutation({
    mutationFn: (f: FormData) => {
      const body = {
        name: String(f.get("name")).trim(),
        strength,
        stores,
        categories,
        keywords: String(f.get("keywords") ?? "")
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean),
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
      toast.add({ title: "Promotion saved", description: "Search order updates within a minute.", type: "success" });
      onSaved();
    },
    onError: (e) => toast.add({ title: "Couldn't save", description: errorText(e), type: "error" }),
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{promotion ? `Edit “${promotion.name}”` : "New promotion"}</DialogTitle>
          <DialogDescription>
            Pick what to lift: stores and categories, and optionally keywords to narrow them (a store plus “cap, prayer mat” lifts only
            those products of that store).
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
          <OutlinedInput label="Name" id="p-name" name="name" defaultValue={promotion?.name ?? ""} required maxLength={100} />

          <div className="grid gap-2">
            <FloatingSelect
              label="Add a store"
              name="store_pick"
              value=""
              isSearchable
              onChange={(v) => v && setStores((s) => (s.includes(v) ? s : [...s, v]))}
              options={(storeList.data?.items ?? []).map((s) => ({ value: s.slug, label: s.name }))}
              placeholder="Search stores…"
            />
            <Chips items={stores} label={storeName} onRemove={(v) => setStores((s) => s.filter((x) => x !== v))} />
          </div>
          <div className="grid gap-2">
            <FloatingSelect
              label="Add a category"
              name="category_pick"
              value=""
              isSearchable
              onChange={(v) => v && setCategories((c) => (c.includes(v) ? c : [...c, v]))}
              options={(categoryList.data ?? []).map((c) => ({ value: c.path, label: c.path.split("/").join(" › ") }))}
              placeholder="Search categories…"
            />
            <Chips items={categories} label={(v) => v.split("/").join(" › ")} onRemove={(v) => setCategories((c) => c.filter((x) => x !== v))} />
          </div>
          <OutlinedInput
            label="Keywords (comma separated, optional)"
            id="p-keywords"
            name="keywords"
            defaultValue={promotion?.keywords.join(", ") ?? ""}
          />

          <div className="grid gap-2">
            <Label>Strength</Label>
            <Segmented
              label="Strength"
              value={strength}
              onChange={setStrength}
              options={STRENGTHS.map((s) => ({ value: s.value, label: s.label }))}
            />
            <p className="text-xs text-ink-muted">{STRENGTHS.find((s) => s.value === strength)?.hint}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FloatingDateTime label="Starts (optional)" name="starts_at" defaultValue={promotion?.starts_at} />
            <FloatingDateTime label="Ends (optional)" name="ends_at" defaultValue={promotion?.ends_at} defaultTime="23:59" />
          </div>

          <div className="flex items-center gap-2">
            <Switch id="p-home" checked={home} onCheckedChange={setHome} />
            <Label htmlFor="p-home">Also show as a shelf on the home page</Label>
          </div>
          {home && (
            <div className="grid gap-4 sm:grid-cols-2">
              <OutlinedInput label="Shelf title" id="p-title" name="home_title" defaultValue={promotion?.home_title ?? ""} maxLength={80} placeholder="Ramadan Special" />
              <OutlinedInput label="Products on shelf" id="p-limit" name="home_limit" type="number" min={4} max={20} defaultValue={promotion?.home_limit ?? 10} />
            </div>
          )}
          <div className="flex items-center gap-2">
            <Switch id="p-active" checked={active} onCheckedChange={setActive} />
            <Label htmlFor="p-active">Active</Label>
          </div>
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="promo-form" disabled={save.isPending}>
            Save promotion
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
