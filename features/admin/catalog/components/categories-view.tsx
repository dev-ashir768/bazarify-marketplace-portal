"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Pencil } from "lucide-react";

import { SearchFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { useCan } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { queryKeys } from "@/lib/query-keys";
import { listCategories, renameCategory, type Category } from "@/services/catalog.service";

import { RenameDialog } from "./rename-dialog";

type Node = Category & { children: Node[] };

function buildTree(items: Category[]): Node[] {
  const byId = new Map<string, Node>(items.map((c) => [c.id, { ...c, children: [] }]));
  const roots: Node[] = [];
  for (const n of byId.values()) (n.parent_id && byId.get(n.parent_id) ? byId.get(n.parent_id)!.children : roots).push(n);
  const sort = (list: Node[]) => {
    list.sort((a, b) => a.name.localeCompare(b.name));
    list.forEach((n) => sort(n.children));
  };
  sort(roots);
  return roots;
}

export function CategoriesView() {
  const qc = useQueryClient();
  const canManage = useCan("catalog:manage");
  const [q, setQ] = useState<string | undefined>();
  const [editing, setEditing] = useState<Category | null>(null);
  const { data, isLoading, error, refetch } = useQuery({ queryKey: queryKeys.catalog.categories(), queryFn: listCategories });
  const rename = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => renameCategory(id, name),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.catalog.categories() });
      setEditing(null);
      toast.add({ title: "Category renamed", description: "Products are re-indexed for search.", type: "success" });
    },
    onError: (e) => toast.add({ title: "Couldn't rename", description: toApiError(e).display, type: "error" }),
  });

  const tree = useMemo(() => buildTree(data ?? []), [data]);
  const matches = (n: Node): boolean =>
    !q || n.name.toLowerCase().includes(q.toLowerCase()) || n.children.some(matches);

  function Row({ n, depth }: { n: Node; depth: number }) {
    if (!matches(n)) return null;
    return (
      <>
        <div className="group flex items-center justify-between border-b border-border py-2 pr-2 text-sm" style={{ paddingLeft: 12 + depth * 20 }}>
          <span className="flex items-center gap-1">
            {n.children.length > 0 ? <ChevronRight className="size-3.5 rotate-90 text-ink-muted" /> : <span className="w-3.5" />}
            <span className={depth === 0 ? "font-medium" : ""}>{n.name}</span>
            <span className="ml-2 text-xs text-ink-muted">{n.slug}</span>
          </span>
          <span className="flex items-center gap-1 opacity-60 group-hover:opacity-100">
            {canManage && (
              <Button size="icon-sm" variant="ghost" aria-label={`Rename ${n.name}`} onClick={() => setEditing(n)}>
                <Pencil className="size-3.5" />
              </Button>
            )}
          </span>
        </div>
        {n.children.map((c) => (
          <Row key={c.id} n={c} depth={depth + 1} />
        ))}
      </>
    );
  }

  return (
    <div>
      <PageHeader
        title="Categories"
        description={`${data?.length ?? "…"} categories, built from vendor data during sync. Rename to fix wording; the tree follows vendors.`}
      />
      <div className="mb-3">
        <SearchFilter value={q} onChange={setQ} placeholder="Find a category" />
      </div>
      {error ? (
        <QueryError error={error} onRetry={() => refetch()} />
      ) : isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="rounded-lg border border-border bg-background">
          {tree.length === 0 ? <p className="p-6 text-center text-sm text-ink-muted">No categories yet.</p> : tree.map((n) => <Row key={n.id} n={n} depth={0} />)}
        </div>
      )}
      {editing && (
        <RenameDialog
          open
          title="Rename category"
          description={editing.path.split("/").join(" › ")}
          value={editing.name}
          busy={rename.isPending}
          onOpenChange={(o) => !o && setEditing(null)}
          onSave={(name) => rename.mutate({ id: editing.id, name })}
        />
      )}
    </div>
  );
}
