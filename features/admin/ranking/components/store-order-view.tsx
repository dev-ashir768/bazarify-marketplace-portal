"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, GripVertical, X } from "lucide-react";

import { FloatingSelect } from "@/components/shared/floating-select";
import { IconButton } from "@/components/shared/icon-button";
import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { useCan } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { getStoreOrder, saveStoreOrder, type StoreOrder } from "@/services/promotions.service";

/**
 * Which stores lead the home page and category pages. The listed stores come first in this order,
 * a few products each, mixed with everyone else, so no single store fills the whole first page.
 */
export function StoreOrderView() {
  const data = useQuery({
    queryKey: queryKeys.ranking.storeOrder(),
    queryFn: getStoreOrder,
  });
  return (
    <div className="space-y-6">
      {data.error && <QueryError error={data.error} />}
      {data.isLoading && <Skeleton className="h-40 w-full" />}
      {/* keyed by the saved order, so the editor restarts from it after a save or reload */}
      {data.data && <Editor key={data.data.ordered.map((s) => s.slug).join("|")} data={data.data} />}
    </div>
  );
}

function Editor({ data }: { data: StoreOrder }) {
  const qc = useQueryClient();
  const canManage = useCan("catalog:manage");
  const serverOrder = data.ordered.map((s) => s.slug);
  const [slugs, setSlugs] = useState<string[]>(serverOrder);
  const [dragging, setDragging] = useState<number | null>(null);
  const names = new Map([...data.ordered, ...data.others].map((s) => [s.slug, s.name]));
  const dirty = slugs.join("|") !== serverOrder.join("|");

  const save = useMutation({
    mutationFn: () => saveStoreOrder(slugs),
    onSuccess: (res) => {
      qc.setQueryData(queryKeys.ranking.storeOrder(), res);
      toast.add({
        title: "Store order saved",
        description: "The home page updates within a minute.",
        type: "success",
      });
    },
    onError: (e) => {
      const err = toApiError(e);
      toast.add({
        title: "Couldn't save",
        description: err.fields[0]?.message ?? err.display,
        type: "error",
      });
    },
  });

  const move = (from: number, to: number) =>
    setSlugs((list) => {
      if (to < 0 || to >= list.length) return list;
      const next = [...list];
      next.splice(to, 0, next.splice(from, 1)[0]);
      return next;
    });

  return (
    <>
      <PageHeader
        title="Store order"
        description="Pick the stores that lead the home page and category pages, and put them in order. Each shows a few products at a time, mixed with other stores, so the page stays varied. Stores not listed rank as usual."
        actions={
          canManage && (
            <>
              <Button variant="outline" disabled={!dirty || save.isPending} onClick={() => setSlugs(serverOrder)}>
                Reset
              </Button>
              <Button disabled={!dirty || save.isPending} onClick={() => save.mutate()}>
                Save order
              </Button>
            </>
          )
        }
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
          <CardHeader>
            <CardTitle className="text-base">Leading stores</CardTitle>
            <CardDescription>
              {slugs.length === 0
                ? "None yet. Every store ranks by rating, sales and stock."
                : `${slugs.length} store${slugs.length > 1 ? "s" : ""}, first one leads. Drag to reorder.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <ol className="grid gap-2">
              {slugs.map((slug, i) => (
                <li
                  key={slug}
                  draggable={canManage}
                  onDragStart={() => setDragging(i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragging !== null) move(dragging, i);
                    setDragging(null);
                  }}
                  onDragEnd={() => setDragging(null)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl bg-surface/50 px-3 py-2.5 ring-1 ring-border/60",
                    dragging === i && "opacity-50",
                  )}
                >
                  <GripVertical className="size-4 shrink-0 cursor-grab text-ink-muted" aria-hidden />
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand/10 text-sm font-medium text-brand">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-medium text-ink">{names.get(slug) ?? slug}</span>
                  {canManage && (
                    <div className="flex items-center gap-1">
                      <IconButton
                        size="icon-sm"
                        variant="ghost"
                        label="Move up"
                        disabled={i === 0}
                        onClick={() => move(i, i - 1)}
                      >
                        <ArrowUp className="size-4" />
                      </IconButton>
                      <IconButton
                        size="icon-sm"
                        variant="ghost"
                        label="Move down"
                        disabled={i === slugs.length - 1}
                        onClick={() => move(i, i + 1)}
                      >
                        <ArrowDown className="size-4" />
                      </IconButton>
                      <IconButton
                        size="icon-sm"
                        variant="ghost"
                        label="Remove"
                        onClick={() => setSlugs((l) => l.filter((s) => s !== slug))}
                      >
                        <X className="size-4" />
                      </IconButton>
                    </div>
                  )}
                </li>
              ))}
            </ol>
            {canManage && (
              <FloatingSelect
                label="Add a store"
                name="store_pick"
                value=""
                isSearchable
                onChange={(v) => v && setSlugs((l) => (l.includes(v) ? l : [...l, v]))}
                options={data.others
                  .concat(data.ordered)
                  .filter((s) => !slugs.includes(s.slug))
                  .map((s) => ({ value: s.slug, label: s.name }))}
                placeholder="Search stores…"
              />
            )}
            {dirty && <p className="text-xs text-ink-muted">Unsaved changes. Press Save order.</p>}
          </CardContent>
        </Card>
        <Card className="h-fit rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
          <CardHeader>
            <CardTitle className="text-base">How it works</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm text-ink-muted">
            <p>
              Each round shows 3 products from the first store, 3 from the second, and so on, then 3 from all other stores. Then
              it repeats.
            </p>
            <p>Applies to the home page (Product wise and Store wise) and category pages. Search keeps relevance first.</p>
            <p>Promotions still add a seasonal boost on top.</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
