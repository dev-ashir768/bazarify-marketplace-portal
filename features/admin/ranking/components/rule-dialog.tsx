"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { toApiError } from "@/lib/api-error";
import { humanize } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { listCategories } from "@/services/catalog.service";
import { createRule, FACTOR_HELP, FACTORS, updateRule, type RankingRule } from "@/services/ranking.service";

/** Create a rule (default or per category) or edit one. Saving recomputes affected rankings. */
export function RuleDialog({ rule, defaults, onClose }: { rule: RankingRule | null; defaults: Record<string, number>; onClose: () => void }) {
  const qc = useQueryClient();
  const [weights, setWeights] = useState<Record<string, number>>(() => ({ ...defaults, ...(rule?.weights ?? {}) }));
  const [active, setActive] = useState(rule?.is_active ?? true);
  const categories = useQuery({ queryKey: queryKeys.catalog.categories(), queryFn: listCategories, enabled: !rule });
  const save = useMutation({
    mutationFn: async (f: { name: string; description: string; category_id: string }) => {
      const body = { name: f.name, description: f.description || null, weights };
      return rule
        ? updateRule(rule.id, { ...body, is_active: rule.scope_key === "default" ? undefined : active })
        : createRule({ ...body, category_id: f.category_id || null });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.ranking.all });
      toast.add({ title: "Rule saved", description: "Rankings are being recomputed.", type: "success" });
      onClose();
    },
    onError: (e) => toast.add({ title: "Couldn't save", description: toApiError(e).fields[0]?.message ?? toApiError(e).display, type: "error" }),
  });
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{rule ? `Edit “${rule.name}”` : "New ranking rule"}</DialogTitle>
          <DialogDescription>
            Weights say how much each factor counts (0 = ignored). Score = weighted average of the factors. A category rule
            overrides the default for that category and its sub-categories.
          </DialogDescription>
        </DialogHeader>
        <form
          id="rule-form"
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            save.mutate({
              name: String(f.get("name")).trim(),
              description: String(f.get("description") ?? "").trim(),
              category_id: String(f.get("category_id") ?? ""),
            });
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor="r-name">Name</Label>
            <Input id="r-name" name="name" defaultValue={rule?.name ?? ""} required minLength={2} maxLength={100} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="r-desc">Description</Label>
            <Input id="r-desc" name="description" defaultValue={rule?.description ?? ""} maxLength={500} />
          </div>
          {!rule && (
            <div className="grid gap-1.5">
              <Label htmlFor="r-cat">Applies to</Label>
              <select id="r-cat" name="category_id" className="h-9 rounded-lg border border-border bg-background px-3 text-sm">
                <option value="">Default (all categories)</option>
                {categories.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.path.split("/").join(" › ")}
                  </option>
                ))}
              </select>
            </div>
          )}
          {rule && rule.scope_key !== "default" && (
            <div className="flex items-center gap-2">
              <Switch id="r-active" checked={active} onCheckedChange={setActive} />
              <Label htmlFor="r-active">Active (off = the default rule applies)</Label>
            </div>
          )}
          <div className="grid gap-3">
            {FACTORS.map((f) => (
              <div key={f} className="grid grid-cols-[1fr_auto] items-center gap-x-3">
                <div>
                  <Label htmlFor={`w-${f}`}>{humanize(f)}</Label>
                  <p className="text-xs text-ink-muted">{FACTOR_HELP[f]}</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={10}
                    step={0.5}
                    value={weights[f] ?? 0}
                    onChange={(e) => setWeights((w) => ({ ...w, [f]: Number(e.target.value) }))}
                    aria-label={`${humanize(f)} weight`}
                    className="w-32 accent-[var(--brand)]"
                  />
                  <span id={`w-${f}`} className="w-16 text-right text-sm tabular-nums">
                    {(weights[f] ?? 0).toFixed(1)} · {total ? Math.round(((weights[f] ?? 0) / total) * 100) : 0}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="rule-form" disabled={save.isPending || total <= 0}>Save rule</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
