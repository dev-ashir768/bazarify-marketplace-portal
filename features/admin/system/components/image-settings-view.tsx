"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw, Trash2 } from "lucide-react";

import { OutlinedInput } from "@/components/shared/outlined-field";
import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { useCan } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { formatNumber, formatPercent } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { cleanupCache, getCacheStats, getImageSettings, updateImageSettings, type ImageSettings } from "@/services/system.service";

const FIELDS: { key: keyof ImageSettings; label: string; help: string; min: number; max: number; step?: number }[] = [
  { key: "webp_quality", label: "WebP quality", help: "1–100. 85 looks sharp at a small size.", min: 1, max: 100 },
  { key: "avif_quality", label: "AVIF quality", help: "1–100. ~55 looks like WebP 85, ~25% smaller.", min: 1, max: 100 },
  { key: "cache_max_gb", label: "Cache size limit (GB)", help: "Oldest-used copies are removed above this.", min: 0.1, max: 1000, step: 0.1 },
  { key: "cache_ttl_days", label: "Keep unused copies (days)", help: "Copies not viewed for this long are removed.", min: 1, max: 365 },
  { key: "max_input_mb", label: "Max source size (MB)", help: "Bigger vendor images are rejected.", min: 1, max: 100 },
  { key: "max_dimension_px", label: "Max source dimension (px)", help: "Protects against huge images.", min: 100, max: 20000 },
  { key: "min_dimension_px", label: "Low-resolution below (px)", help: "Longest side under this is flagged low-res.", min: 1, max: 5000 },
  { key: "blur_threshold", label: "Blurry below (sharpness)", help: "Sharp photos score 150–600, blurred under 10.", min: 0, max: 1000, step: 0.5 },
];

export function ImageSettingsView() {
  const qc = useQueryClient();
  const canManage = useCan("images:manage");
  const settings = useQuery({ queryKey: queryKeys.system.imageSettings(), queryFn: getImageSettings });
  const stats = useQuery({ queryKey: queryKeys.system.cache(), queryFn: getCacheStats });
  const save = useMutation({
    mutationFn: updateImageSettings,
    onSuccess: (s) => {
      qc.setQueryData(queryKeys.system.imageSettings(), s);
      toast.add({ title: "Image settings saved", description: "New images use them; existing copies are rebuilt when next requested.", type: "success" });
    },
    onError: (e) => toast.add({ title: "Couldn't save", description: toApiError(e).fields[0]?.message ?? toApiError(e).display, type: "error" }),
  });
  const cleanup = useMutation({
    mutationFn: cleanupCache,
    onSuccess: (_, all) => {
      qc.invalidateQueries({ queryKey: queryKeys.system.cache() });
      toast.add({ title: all ? "Cache clearing queued" : "Cleanup queued", description: "Images are rebuilt on demand.", type: "success" });
    },
    onError: (e) => toast.add({ title: "Couldn't start", description: toApiError(e).display, type: "error" }),
  });
  const refreshing = settings.isFetching || stats.isFetching;
  const s = settings.data;
  const st = stats.data;
  return (
    <div className="space-y-6">
      <PageHeader
        title="Image settings"
        description="How vendor images are checked, optimised (WebP/AVIF) and cached on the server."
        actions={
          <Button variant="outline" disabled={refreshing} onClick={() => Promise.all([settings.refetch(), stats.refetch()])}>
            <RefreshCw className={refreshing ? "size-4 animate-spin" : "size-4"} /> Refresh
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard loading={!st} label="Cached copies" value={formatNumber(st?.entries)} />
        <StatCard loading={!st} label="Cache size" value={st ? `${(st.usage_bytes / 1024 ** 3).toFixed(2)} GB` : "—"} hint={st ? `${formatPercent(st.usage_ratio)} of the limit` : undefined} />
        <StatCard loading={!st} label="Cache hit rate" value={formatPercent(st?.hit_ratio)} hint={`${formatNumber(st?.hits)} hits · ${formatNumber(st?.misses)} misses`} />
        <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
          <CardContent className="space-y-2">
            <p className="text-sm text-ink-muted">Cache</p>
            {canManage && (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={cleanup.isPending} onClick={() => cleanup.mutate(false)}>Clean up now</Button>
                <Button size="sm" variant="destructive" disabled={cleanup.isPending} onClick={() => cleanup.mutate(true)}>
                  <Trash2 className="size-3.5" /> Clear all
                </Button>
              </div>
            )}
            <p className="text-xs text-ink-muted">Safe: copies are rebuilt from vendor images when requested.</p>
          </CardContent>
        </Card>
      </div>
      {settings.error && <QueryError error={settings.error} onRetry={() => settings.refetch()} />}
      {!s && !settings.error && (
        <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
          <CardHeader>
            <CardTitle className="text-base">Settings</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-12.5 w-full rounded-lg" />
            ))}
          </CardContent>
        </Card>
      )}
      {s && (
        <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
          <CardHeader>
            <CardTitle className="text-base">Settings</CardTitle>
            <CardDescription>
              Sizes made: {Object.entries(s.profiles ?? {}).map(([n, px]) => `${n} ${px}px`).join(" · ")}. Made at import: {(s.eager_variants ?? []).join(", ")}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              key={JSON.stringify(s)}
              className="grid gap-4 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const body: Record<string, number | boolean> = { avif_enabled: f.get("avif_enabled") === "on", enhance_enabled: f.get("enhance_enabled") === "on" };
                for (const fld of FIELDS) body[fld.key] = Number(f.get(fld.key));
                save.mutate(body);
              }}
            >
              <fieldset disabled={!canManage} className="contents">
                {FIELDS.map((fld) => (
                  <OutlinedInput
                    key={fld.key}
                    label={fld.label}
                    id={fld.key} name={fld.key} type="number" min={fld.min} max={fld.max} step={fld.step ?? 1} defaultValue={String(s[fld.key])} required
                    hint={fld.help}
                  />
                ))}
                <label className="flex items-center gap-2 text-sm sm:col-span-2">
                  <input type="checkbox" name="avif_enabled" defaultChecked={s.avif_enabled} className="size-4 accent-[var(--brand)]" />
                  Serve AVIF to browsers that support it (made on demand)
                </label>
                <label className="flex items-center gap-2 text-sm sm:col-span-2">
                  <input type="checkbox" name="enhance_enabled" defaultChecked={s.enhance_enabled} className="size-4 accent-[var(--brand)]" />
                  AI-upscale photos below the minimum size (2x, only when the vendor has no bigger copy; takes ~10 s per photo)
                </label>
                {canManage && (
                  <div className="sm:col-span-2">
                    <Button type="submit" disabled={save.isPending}>Save settings</Button>
                  </div>
                )}
              </fieldset>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
