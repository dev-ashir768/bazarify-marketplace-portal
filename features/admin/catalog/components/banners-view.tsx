"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, ImagePlus, Pencil, Trash2 } from "lucide-react";

import { FloatingDateTime } from "@/components/shared/floating-date-time";
import { FloatingSelect } from "@/components/shared/floating-select";
import { ImageDropzone } from "@/components/shared/image-dropzone";
import { OutlinedInput } from "@/components/shared/outlined-field";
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
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { useCan } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { formatDateTime } from "@/lib/format";
import { mediaSrc } from "@/lib/media";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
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
import { IconButton } from "@/components/shared/icon-button";

const ACCEPT = "image/jpeg,image/png,image/webp";
const MAX_MB = 10;

/** Match website slot frames so the dropzone looks like the real banner size. */
const SLOT_ASPECT: Record<BannerPlacement, string> = {
  hero: "1283/447",
  side_top: "414/300",
  side_bottom: "414/300",
};

function errorText(e: unknown) {
  const err = toApiError(e);
  return err.fields[0]?.message ?? err.display;
}

/** The local "YYYY-MM-DDTHH:mm" a date field submits -> ISO (UTC), or null when empty. */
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
  const [fileError, setFileError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ title?: string; alt_text?: string }>({});
  const rules = useQuery({ queryKey: queryKeys.catalog.bannerSizeRules(), queryFn: getBannerSizeRules, staleTime: Infinity });
  // Checked against the chosen slot: the new image if one is picked, else the current one.
  const dims = picked ?? (banner ? { width: banner.width, height: banner.height } : null);
  const problem = dims ? sizeProblem(rules.data?.[slot], dims.width, dims.height) : null;
  const previewSrc = preview ?? (banner ? mediaSrc(banner.image_url) : null);

  function applyFile(next: File | null) {
    if (preview) URL.revokeObjectURL(preview);
    setFile(next);
    setFileError(null);
    setPicked(null);
    if (!next) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(next);
    setPreview(url);
    const img = new Image();
    img.onload = () => setPicked({ width: img.naturalWidth, height: img.naturalHeight });
    img.src = url;
  }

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
            JPEG, PNG or WebP up to {MAX_MB} MB, sized for its slot. It is resized and saved as WebP.
          </DialogDescription>
        </DialogHeader>
        <form
          id="banner-form"
          noValidate
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const title = String(f.get("title") ?? "").trim();
            const alt = String(f.get("alt_text") ?? "").trim();
            const nextErrors: { title?: string; alt_text?: string } = {};
            if (!title) nextErrors.title = "Give this banner a name.";
            if (!alt) nextErrors.alt_text = "Describe what the banner shows.";
            setFieldErrors(nextErrors);
            if (!banner && !file) {
              setFileError("Add an image for this banner.");
              return;
            }
            if (Object.keys(nextErrors).length || problem) return;
            save.mutate(e.currentTarget);
          }}
        >
          <ImageDropzone
            label={banner ? "Replace image (optional)" : "Image"}
            accept={ACCEPT}
            maxMb={MAX_MB}
            aspect={SLOT_ASPECT[slot]}
            previewUrl={previewSrc}
            error={fileError ?? problem}
            hint={
              dims && !problem
                ? `${dims.width} × ${dims.height} px fits this slot.`
                : PLACEMENTS.find((p) => p.value === slot)?.hint
            }
            onReject={(msg) => setFileError(msg)}
            onFile={applyFile}
          />
          <FloatingSelect
            label="Where on the home page"
            name="placement"
            value={slot}
            onChange={(v) => v && setSlot(v as BannerPlacement)}
            options={PLACEMENTS.map((p) => ({ value: p.value, label: p.label }))}
            isClearable={false}
          />
          <OutlinedInput
            id="b-title"
            label="Name (only shown here)"
            name="title"
            defaultValue={banner?.title ?? ""}
            maxLength={120}
            error={fieldErrors.title}
            onChange={() => fieldErrors.title && setFieldErrors((e) => ({ ...e, title: undefined }))}
          />
          <OutlinedInput
            id="b-alt"
            label="What the banner says"
            name="alt_text"
            defaultValue={banner?.alt_text ?? ""}
            maxLength={200}
            placeholder="e.g. Ayesha Collection: everyday elegance"
            hint="Read aloud by screen readers and shown if the image can't load."
            error={fieldErrors.alt_text}
            onChange={() => fieldErrors.alt_text && setFieldErrors((e) => ({ ...e, alt_text: undefined }))}
          />
          <OutlinedInput
            id="b-link"
            label="Link (optional)"
            name="link_url"
            defaultValue={banner?.link_url ?? ""}
            maxLength={1000}
            placeholder="/search?q=lawn or https://…"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FloatingDateTime label="Show from (optional)" name="starts_at" defaultValue={banner?.starts_at} />
            <FloatingDateTime label="Show until (optional)" name="ends_at" defaultValue={banner?.ends_at} defaultTime="23:59" />
          </div>
          <div className="grid grid-cols-2 items-center gap-4">
            <OutlinedInput
              id="b-order"
              label="Order"
              name="sort_order"
              type="number"
              min={0}
              max={10000}
              defaultValue={banner?.sort_order ?? 0}
            />
            <div className="flex items-center gap-2 pt-2">
              <Switch id="b-active" checked={active} onCheckedChange={setActive} />
              <Label htmlFor="b-active">Show on the website</Label>
            </div>
          </div>
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="banner-form"
            disabled={save.isPending || !!problem || (!!file && !picked)}
          >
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
    <li className={cn("overflow-hidden rounded-lg border border-border bg-background transition-colors hover:border-ink-muted/40", !banner.is_active && "opacity-75")}>
      {/* eslint-disable-next-line @next/next/no-img-element -- served by our media endpoint */}
      <img
        src={mediaSrc(banner.image_url)}
        alt={banner.alt_text}
        className="w-full border-b border-border bg-surface object-cover"
        style={{ aspectRatio: SLOT_ASPECT[banner.placement] }}
        loading="lazy"
      />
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
            <IconButton size="icon" variant="ghost" label="Move earlier" disabled={first} onClick={() => onMove(-1)}>
              <ArrowUp />
            </IconButton>
            <IconButton size="icon" variant="ghost" label="Move later" disabled={last} onClick={() => onMove(1)}>
              <ArrowDown />
            </IconButton>
            <IconButton size="icon" variant="ghost" label="Edit" onClick={onEdit}>
              <Pencil />
            </IconButton>
            <IconButton size="icon" variant="ghost" label="Delete" onClick={onDelete}>
              <Trash2 />
            </IconButton>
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
        <div className="grid gap-6">
          {PLACEMENTS.map((p) => {
            const group = (data ?? []).filter((b) => b.placement === p.value);
            return (
              <section key={p.value} aria-labelledby={`pl-${p.value}`} className="overflow-hidden rounded-lg border border-border bg-background">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
                  <div>
                    <h2 id={`pl-${p.value}`} className="flex items-center gap-2 text-base font-semibold">
                      {p.label}
                      {!isLoading && <span className="text-xs font-normal text-ink-muted">{group.length}</span>}
                    </h2>
                    <p className="text-sm text-ink-muted">{p.hint}</p>
                  </div>
                  {canManage && (
                    <Button variant="outline" size="sm" onClick={() => setEditing({ banner: null, placement: p.value })}>
                      <ImagePlus /> Add here
                    </Button>
                  )}
                </div>
                <div className="p-4">
                  {isLoading ? (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {Array.from({ length: p.value === "hero" ? 2 : 3 }).map((_, i) => (
                        <div key={i} className="overflow-hidden rounded-lg border border-border">
                          <Skeleton className="w-full rounded-none" style={{ aspectRatio: SLOT_ASPECT[p.value] }} />
                          <div className="space-y-2 p-3">
                            <Skeleton className="h-4 w-2/3" />
                            <Skeleton className="h-3 w-1/2" />
                            <Skeleton className="h-3 w-1/3" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : group.length === 0 ? (
                    <Empty className="border border-dashed py-10">
                      <EmptyHeader>
                        <EmptyMedia variant="icon">
                          <ImagePlus />
                        </EmptyMedia>
                        <EmptyTitle>No banners here yet</EmptyTitle>
                        <EmptyDescription>The website shows an empty placeholder until you add one.</EmptyDescription>
                      </EmptyHeader>
                    </Empty>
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
                </div>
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
