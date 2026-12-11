"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, ImagePlus, Pencil, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { useCan } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { formatDateTime } from "@/lib/format";
import { mediaSrc } from "@/lib/media";
import { queryKeys } from "@/lib/query-keys";
import {
  createBanner,
  deleteBanner,
  listBanners,
  PLACEMENTS,
  getBannerSizeRules,
  replaceBannerImage,
  sizeProblem,
  updateBanner,
  type AdminBanner,
  type BannerPlacement,
} from "@/services/content.service";

const ACCEPT = "image/jpeg,image/png,image/webp";
const MAX_MB = 10;

function errorText(e: unknown) {
  const err = toApiError(e);
  return err.fields[0]?.message ?? err.display;
}

/** ISO (UTC) <-> the browser's local "YYYY-MM-DDTHH:mm" used by datetime-local inputs. */
function toLocalInput(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
function fromLocalInput(v: FormDataEntryValue | null) {
  const s = String(v ?? "");
  return s ? new Date(s).toISOString() : null;
}

function bannerState(b: AdminBanner): { label: string; tone: Tone } {
  if (b.live) return { label: "Live", tone: "success" };
  if (!b.is_active) return { label: "Off", tone: "neutral" };
  const now = Date.now();
  if (b.starts_at && new Date(b.starts_at).getTime() > now) return { label: "Scheduled", tone: "info" };
  return { label: "Ended", tone: "warning" };
}

function BannerDialog({
  banner,
  placement,
  onClose,
}: {
  banner: AdminBanner | null;
  placement: BannerPlacement;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [active, setActive] = useState(banner?.is_active ?? true);
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [picked, setPicked] = useState<{ width: number; height: number } | null>(null);
  const [slot, setSlot] = useState<BannerPlacement>(banner?.placement ?? placement);
  const rules = useQuery({ queryKey: queryKeys.catalog.bannerSizeRules(), queryFn: getBannerSizeRules, staleTime: Infinity });
  // Checked against the chosen slot: the new image if one is picked, else the current one.
  const dims = picked ?? (banner ? { width: banner.width, height: banner.height } : null);
  const problem = dims ? sizeProblem(rules.data?.[slot], dims.width, dims.height) : null;

  const save = useMutation({
    mutationFn: async (form: HTMLFormElement) => {
      const f = new FormData(form);
      const fields = {
        title: String(f.get("title")).trim(),
        alt_text: String(f.get("alt_text")).trim(),
        link_url: String(f.get("link_url") ?? "").trim() || null,
        placement: slot,
        sort_order: Number(f.get("sort_order") || 0),
        is_active: active,
        starts_at: fromLocalInput(f.get("starts_at")),
        ends_at: fromLocalInput(f.get("ends_at")),
      };
      if (!banner) {
        const body = new FormData();
        body.append("file", file!);
        for (const [k, v] of Object.entries(fields)) if (v !== null) body.append(k, String(v));
        return createBanner(body);
      }
      // New image first, moved to the chosen slot with it (the old image may not fit that slot).
      if (file) await replaceBannerImage(banner.id, file, slot !== banner.placement ? slot : undefined);
      return updateBanner(banner.id, fields);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.catalog.banners() });
      toast.add({ title: banner ? "Banner saved" : "Banner added", description: "The website shows it within a minute.", type: "success" });
      onClose();
    },
    onError: (e) => toast.add({ title: "Couldn't save", description: errorText(e), type: "error" }),
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{banner ? `Edit “${banner.title}”` : "Add banner"}</DialogTitle>
          <DialogDescription>
            JPEG, PNG or WebP up to {MAX_MB} MB, sized for its slot (checked below). It is resized and saved as WebP.
          </DialogDescription>
        </DialogHeader>
        <form
          id="banner-form"
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!banner && !file) return toast.add({ title: "Choose an image first", type: "error" });
            if (problem) return;
            save.mutate(e.currentTarget);
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor="b-file">{banner ? "Replace image (optional)" : "Image"}</Label>
            {(preview ?? banner) && (
              // eslint-disable-next-line @next/next/no-img-element -- local blob / proxied preview
              <img
                src={preview ?? mediaSrc(banner!.image_url)}
                alt=""
                className="max-h-48 w-full rounded-lg border border-border bg-surface object-contain"
              />
            )}
            <Input
              id="b-file"
              type="file"
              accept={ACCEPT}
              required={!banner}
              onChange={(e) => {
                const picked = e.target.files?.[0] ?? null;
                if (picked && picked.size > MAX_MB * 1024 * 1024) {
                  e.target.value = "";
                  return toast.add({ title: `Image is larger than ${MAX_MB} MB`, type: "error" });
                }
                if (preview) URL.revokeObjectURL(preview);
                const url = picked ? URL.createObjectURL(picked) : null;
                setFile(picked);
                setPreview(url);
                setPicked(null);
                if (url) {
                  const img = new Image();
                  img.onload = () => setPicked({ width: img.naturalWidth, height: img.naturalHeight });
                  img.src = url;
                }
              }}
              aria-invalid={!!problem}
              aria-describedby="b-file-help"
            />
            <p id="b-file-help" className={problem ? "text-xs text-destructive" : "text-xs text-ink-muted"}>
              {problem ??
                (dims
                  ? `${dims.width} × ${dims.height} px fits this slot.`
                  : PLACEMENTS.find((p) => p.value === slot)?.hint)}
            </p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="b-placement">Where on the home page</Label>
            <select
              id="b-placement"
              name="placement"
              value={slot}
              onChange={(e) => setSlot(e.target.value as BannerPlacement)}
              className="h-9 rounded-lg border border-border bg-background px-3 text-sm"
            >
              {PLACEMENTS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="b-title">Name (only shown here)</Label>
            <Input id="b-title" name="title" defaultValue={banner?.title ?? ""} required maxLength={120} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="b-alt">What the banner says</Label>
            <Input
              id="b-alt"
              name="alt_text"
              defaultValue={banner?.alt_text ?? ""}
              required
              maxLength={200}
              placeholder="e.g. Ayesha Collection: everyday elegance"
            />
            <p className="text-xs text-ink-muted">Read aloud by screen readers and shown if the image can&apos;t load.</p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="b-link">Link (optional)</Label>
            <Input
              id="b-link"
              name="link_url"
              defaultValue={banner?.link_url ?? ""}
              maxLength={1000}
              placeholder="/search?q=lawn or https://…"
              pattern="(/[^/].*|/|https?://.+)"
              title="A page on the site (starting with /) or a full https:// address"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="b-start">Show from (optional)</Label>
              <Input id="b-start" name="starts_at" type="datetime-local" defaultValue={toLocalInput(banner?.starts_at)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="b-end">Show until (optional)</Label>
              <Input id="b-end" name="ends_at" type="datetime-local" defaultValue={toLocalInput(banner?.ends_at)} />
            </div>
          </div>
          <div className="grid grid-cols-2 items-end gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="b-order">Order</Label>
              <Input id="b-order" name="sort_order" type="number" min={0} max={10000} defaultValue={banner?.sort_order ?? 0} />
            </div>
            <div className="flex h-9 items-center gap-2">
              <Switch id="b-active" checked={active} onCheckedChange={setActive} />
              <Label htmlFor="b-active">Show on the website</Label>
            </div>
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="banner-form" disabled={save.isPending || !!problem || (!!file && !picked)}>
            {save.isPending ? "Saving…" : banner ? "Save" : "Add banner"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function BannerCard({
  banner,
  canManage,
  first,
  last,
  onEdit,
  onMove,
  onDelete,
}: {
  banner: AdminBanner;
  canManage: boolean;
  first: boolean;
  last: boolean;
  onEdit: () => void;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
}) {
  const qc = useQueryClient();
  const toggle = useMutation({
    mutationFn: (is_active: boolean) => updateBanner(banner.id, { is_active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.catalog.banners() }),
    onError: (e) => toast.add({ title: "Couldn't update", description: errorText(e), type: "error" }),
  });
  const state = bannerState(banner);
  return (
    <li className="overflow-hidden rounded-xl border border-border bg-background">
      {/* eslint-disable-next-line @next/next/no-img-element -- proxied API image */}
      <img src={mediaSrc(banner.image_url)} alt={banner.alt_text} className="aspect-[16/7] w-full bg-surface object-cover" loading="lazy" />
      <div className="grid gap-2 p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-medium">{banner.title}</p>
            <p className="truncate text-xs text-ink-muted">{banner.link_url ?? "No link"}</p>
          </div>
          <StatusBadge tone={state.tone} label={state.label} />
        </div>
        {(banner.starts_at || banner.ends_at) && (
          <p className="text-xs text-ink-muted">
            {banner.starts_at ? `From ${formatDateTime(banner.starts_at)}` : "Now"} →{" "}
            {banner.ends_at ? formatDateTime(banner.ends_at) : "no end"}
          </p>
        )}
        <p className="text-xs text-ink-muted">
          {banner.width} × {banner.height} px · {Math.round(banner.size_bytes / 1024)} KB
        </p>
        {canManage && (
          <div className="flex items-center gap-1 border-t border-border pt-2">
            <Switch
              checked={banner.is_active}
              disabled={toggle.isPending}
              onCheckedChange={(v) => toggle.mutate(v)}
              aria-label={banner.is_active ? "Turn off" : "Turn on"}
            />
            <span className="mr-auto pl-1 text-xs text-ink-muted">{banner.is_active ? "On" : "Off"}</span>
            <Button size="icon" variant="ghost" aria-label="Move earlier" disabled={first} onClick={() => onMove(-1)}>
              <ArrowUp />
            </Button>
            <Button size="icon" variant="ghost" aria-label="Move later" disabled={last} onClick={() => onMove(1)}>
              <ArrowDown />
            </Button>
            <Button size="icon" variant="ghost" aria-label="Edit" onClick={onEdit}>
              <Pencil />
            </Button>
            <Button size="icon" variant="ghost" aria-label="Delete" onClick={onDelete}>
              <Trash2 />
            </Button>
          </div>
        )}
      </div>
    </li>
  );
}

export function BannersView() {
  const qc = useQueryClient();
  const canManage = useCan("catalog:manage");
  const [editing, setEditing] = useState<{ banner: AdminBanner | null; placement: BannerPlacement } | null>(null);
  const [deleting, setDeleting] = useState<AdminBanner | null>(null);
  const { data, isLoading, error, refetch } = useQuery({ queryKey: queryKeys.catalog.banners(), queryFn: listBanners });

  const reorder = useMutation({
    // Rewrite the whole group's order (0, 10, 20…) so ties and gaps never cause surprises.
    mutationFn: (group: AdminBanner[]) =>
      Promise.all(group.map((b, i) => (b.sort_order === i * 10 ? null : updateBanner(b.id, { sort_order: i * 10 })))),
    onSettled: () => qc.invalidateQueries({ queryKey: queryKeys.catalog.banners() }),
    onError: (e) => toast.add({ title: "Couldn't reorder", description: errorText(e), type: "error" }),
  });
  const remove = useMutation({
    mutationFn: (b: AdminBanner) => deleteBanner(b.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.catalog.banners() });
      toast.add({ title: "Banner deleted", type: "success" });
      setDeleting(null);
    },
    onError: (e) => toast.add({ title: "Couldn't delete", description: errorText(e), type: "error" }),
  });

  return (
    <div>
      <PageHeader
        title="Home banners"
        description="Artwork for the sliders at the top of the website's home page. Changes show on the site within a minute."
        actions={
          canManage && (
            <Button onClick={() => setEditing({ banner: null, placement: "hero" })}>
              <ImagePlus /> Add banner
            </Button>
          )
        }
      />
      {error ? (
        <QueryError error={error} onRetry={() => refetch()} />
      ) : (
        <div className="grid gap-8">
          {PLACEMENTS.map((p) => {
            const group = (data ?? []).filter((b) => b.placement === p.value);
            return (
              <section key={p.value} aria-labelledby={`pl-${p.value}`} className="grid gap-3">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h2 id={`pl-${p.value}`} className="text-base font-semibold">
                      {p.label}
                    </h2>
                    <p className="text-sm text-ink-muted">{p.hint}</p>
                  </div>
                  {canManage && (
                    <Button variant="outline" size="sm" onClick={() => setEditing({ banner: null, placement: p.value })}>
                      <ImagePlus /> Add here
                    </Button>
                  )}
                </div>
                {isLoading ? (
                  <Skeleton className="h-48 w-full rounded-xl" />
                ) : group.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-ink-muted">
                    No banners here yet. The website shows its built-in artwork until you add one.
                  </p>
                ) : (
                  <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {group.map((b, i) => (
                      <BannerCard
                        key={b.id}
                        banner={b}
                        canManage={canManage}
                        first={i === 0}
                        last={i === group.length - 1}
                        onEdit={() => setEditing({ banner: b, placement: p.value })}
                        onDelete={() => setDeleting(b)}
                        onMove={(dir) => {
                          const next = [...group];
                          [next[i], next[i + dir]] = [next[i + dir], next[i]];
                          reorder.mutate(next);
                        }}
                      />
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
      {editing && <BannerDialog banner={editing.banner} placement={editing.placement} onClose={() => setEditing(null)} />}
      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              It disappears from the website and its image is removed. This can&apos;t be undone; to hide it for now, turn it off instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={remove.isPending} onClick={() => deleting && remove.mutate(deleting)}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
