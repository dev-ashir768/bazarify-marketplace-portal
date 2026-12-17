"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, ChevronDown, GripVertical, Plus, Star, X } from "lucide-react";

import { FloatingSelect } from "@/components/shared/floating-select";
import { IconButton } from "@/components/shared/icon-button";
import { OutlinedInput } from "@/components/shared/outlined-field";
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
import { listProducts } from "@/services/catalog.service";
import { getStoreOrder, saveStoreOrder, type StoreOrder } from "@/services/promotions.service";

type Row = { id: string; slug: string; name: string; products: { id: string; title: string }[] };

const sameRows = (a: Row[], b: Row[]) =>
  JSON.stringify(a.map((r) => [r.slug, r.products.map((p) => p.id)])) ===
  JSON.stringify(b.map((r) => [r.slug, r.products.map((p) => p.id)]));

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/**
 * Which stores lead the home page and category pages. The listed stores come first in this order,
 * a few products each, mixed with everyone else, so no single store fills the whole first page.
 * Inside a leading store, chosen products can lead too.
 */
export function StoreOrderView() {
  const data = useQuery({ queryKey: queryKeys.ranking.storeOrder(), queryFn: getStoreOrder });
  return (
    <div className="space-y-6">
      {data.error && <QueryError error={data.error} />}
      {data.isLoading && <Skeleton className="h-40 w-full" />}
      {/* keyed by the saved state, so the editor restarts from it after a save or reload */}
      {data.data && (
        <Editor
          key={data.data.ordered.map((s) => `${s.slug}:${s.featured.map((p) => p.id).join(",")}`).join("|")}
          data={data.data}
        />
      )}
    </div>
  );
}

function ProductAdder({ storeId, onPick }: { storeId: string; onPick: (id: string, title: string) => void }) {
  const [text, setText] = useState("");
  const q = useDebounced(text.trim(), 250);
  const res = useQuery({
    queryKey: ["store-order", "products", storeId, q],
    queryFn: () => listProducts({ q: q || undefined, store_id: storeId, limit: 6, offset: 0 }),
  });
  return (
    <div className="grid gap-2">
      <OutlinedInput
        label="Find this store's product"
        id={`so-${storeId}`}
        name={`so_${storeId}`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
      />
      <ul className="grid gap-1 rounded-lg bg-surface/60 p-1">
        {res.data?.items.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onPick(p.id, p.title)}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-card"
            >
              <Plus className="size-3.5 shrink-0 text-brand" />
              <span className="truncate">{p.title}</span>
            </button>
          </li>
        ))}
        {res.data && res.data.items.length === 0 && <li className="px-2 py-1.5 text-sm text-ink-muted">No products found.</li>}
      </ul>
    </div>
  );
}

function Editor({ data }: { data: StoreOrder }) {
  const qc = useQueryClient();
  const canManage = useCan("catalog:manage");
  const initial: Row[] = data.ordered.map((s) => ({ id: s.id, slug: s.slug, name: s.name, products: s.featured }));
  const [rows, setRows] = useState<Row[]>(initial);
  const [open, setOpen] = useState<string | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const dirty = !sameRows(rows, initial);

  const save = useMutation({
    mutationFn: () => saveStoreOrder(rows.map((r) => ({ slug: r.slug, products: r.products.map((p) => p.id) }))),
    onSuccess: (res) => {
      qc.setQueryData(queryKeys.ranking.storeOrder(), res);
      toast.add({ title: "Store order saved", description: "The home page updates within a minute.", type: "success" });
    },
    onError: (e) => {
      const err = toApiError(e);
      toast.add({ title: "Couldn't save", description: err.fields[0]?.message ?? err.display, type: "error" });
    },
  });

  const move = (from: number, to: number) =>
    setRows((list) => {
      if (to < 0 || to >= list.length) return list;
      const next = [...list];
      next.splice(to, 0, next.splice(from, 1)[0]);
      return next;
    });
  const patch = (slug: string, fn: (r: Row) => Row) => setRows((list) => list.map((r) => (r.slug === slug ? fn(r) : r)));
  const pickable = [...data.others, ...data.ordered].filter((s) => !rows.some((r) => r.slug === s.slug));

  return (
    <>
      <PageHeader
        title="Store order"
        description="Pick the stores that lead the home page and category pages, and put them in order. Each shows a few products at a time, mixed with other stores, so the page stays varied. Stores not listed rank as usual."
        actions={
          canManage && (
            <>
              <Button variant="outline" disabled={!dirty || save.isPending} onClick={() => setRows(initial)}>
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
              {rows.length === 0
                ? "None yet. Every store ranks by rating, sales and stock."
                : `${rows.length} store${rows.length > 1 ? "s" : ""}, first one leads. Drag to reorder.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <ol className="grid gap-2">
              {rows.map((row, i) => (
                <li
                  key={row.slug}
                  draggable={canManage && open !== row.slug}
                  onDragStart={() => setDragging(i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragging !== null) move(dragging, i);
                    setDragging(null);
                  }}
                  onDragEnd={() => setDragging(null)}
                  className={cn("rounded-xl bg-surface/50 ring-1 ring-border/60", dragging === i && "opacity-50")}
                >
                  <div className="flex items-center gap-3 px-3 py-2.5">
                    <GripVertical className="size-4 shrink-0 cursor-grab text-ink-muted" aria-hidden />
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand/10 text-sm font-medium text-brand">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium text-ink">{row.name}</span>
                    <button
                      type="button"
                      onClick={() => setOpen(open === row.slug ? null : row.slug)}
                      className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-ink-muted hover:bg-card hover:text-ink"
                      aria-expanded={open === row.slug}
                    >
                      <Star className="size-3.5" />
                      {row.products.length > 0 ? `${row.products.length} featured` : "Feature products"}
                      <ChevronDown className={cn("size-3.5 transition-transform", open === row.slug && "rotate-180")} />
                    </button>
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
                          disabled={i === rows.length - 1}
                          onClick={() => move(i, i + 1)}
                        >
                          <ArrowDown className="size-4" />
                        </IconButton>
                        <IconButton
                          size="icon-sm"
                          variant="ghost"
                          label="Remove"
                          onClick={() => setRows((l) => l.filter((r) => r.slug !== row.slug))}
                        >
                          <X className="size-4" />
                        </IconButton>
                      </div>
                    )}
                  </div>
                  {open === row.slug && (
                    <div className="grid gap-3 border-t border-border/60 px-3 py-3">
                      <p className="text-xs text-ink-muted">
                        These products of {row.name} come first inside the store, in this order. The rest of the store follows its
                        normal ranking.
                      </p>
                      {row.products.length > 0 && (
                        <ol className="grid gap-1">
                          {row.products.map((p, pi) => (
                            <li
                              key={p.id}
                              className="flex items-center gap-2 rounded-lg bg-card px-2.5 py-1.5 text-sm ring-1 ring-border/60"
                            >
                              <span className="w-5 text-xs text-ink-muted">{pi + 1}</span>
                              <span className="min-w-0 flex-1 truncate">{p.title}</span>
                              {canManage && (
                                <>
                                  <IconButton
                                    size="icon-sm"
                                    variant="ghost"
                                    label="Move up"
                                    disabled={pi === 0}
                                    onClick={() =>
                                      patch(row.slug, (r) => {
                                        const next = [...r.products];
                                        next.splice(pi - 1, 0, next.splice(pi, 1)[0]);
                                        return { ...r, products: next };
                                      })
                                    }
                                  >
                                    <ArrowUp className="size-3.5" />
                                  </IconButton>
                                  <IconButton
                                    size="icon-sm"
                                    variant="ghost"
                                    label="Remove"
                                    onClick={() =>
                                      patch(row.slug, (r) => ({ ...r, products: r.products.filter((x) => x.id !== p.id) }))
                                    }
                                  >
                                    <X className="size-3.5" />
                                  </IconButton>
                                </>
                              )}
                            </li>
                          ))}
                        </ol>
                      )}
                      {canManage && (
                        <ProductAdder
                          storeId={row.id}
                          onPick={(id, title) =>
                            patch(row.slug, (r) =>
                              r.products.some((x) => x.id === id) ? r : { ...r, products: [...r.products, { id, title }] },
                            )
                          }
                        />
                      )}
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
                onChange={(v) => {
                  const s = pickable.find((x) => x.slug === v);
                  if (s) setRows((l) => [...l, { id: s.id, slug: s.slug, name: s.name, products: [] }]);
                }}
                options={pickable.map((s) => ({ value: s.slug, label: s.name }))}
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
            <p>Use &ldquo;Feature products&rdquo; on a store to pick which of its products lead inside it.</p>
            <p>Applies to the home page (Product wise and Store wise) and category pages. Search keeps relevance first.</p>
            <p>Promotions still add a seasonal boost on top.</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
