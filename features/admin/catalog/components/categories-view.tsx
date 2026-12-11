"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";

import { SearchFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { FloatingSelect } from "@/components/shared/floating-select";
import { OutlinedInput } from "@/components/shared/outlined-field";
import { QueryError } from "@/components/shared/query-error";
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
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { useCan } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { queryKeys } from "@/lib/query-keys";
import { createCategory, deleteCategory, listCategories, renameCategory, type Category } from "@/services/catalog.service";

import { categoryOptions } from "../hooks/use-category-options";
import { RenameDialog } from "./rename-dialog";
import { IconButton } from "@/components/shared/icon-button";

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

function NewCategoryDialog({
  parentId,
  categories,
  busy,
  onClose,
  onSave,
}: {
  parentId: string | null;
  categories: Category[];
  busy: boolean;
  onClose: () => void;
  onSave: (name: string, parentId: string | null) => void;
}) {
  const [parent, setParent] = useState<string | undefined>(parentId ?? undefined);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New category</DialogTitle>
          <DialogDescription>Leave the parent empty for a top-level category. Products go in the most specific one.</DialogDescription>
        </DialogHeader>
        <form
          id="new-category"
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const name = String(new FormData(e.currentTarget).get("name")).trim();
            if (name) onSave(name, parent ?? null);
          }}
        >
          <FloatingSelect
            label="Parent (optional)"
            name="parent"
            options={categoryOptions(categories)}
            value={parent ?? ""}
            onChange={setParent}
            isClearable
            portalMenu
          />
          <OutlinedInput id="new-category-name" label="Name" name="name" required maxLength={150} autoFocus />
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="new-category" disabled={busy}>Create</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function CategoriesView() {
  const qc = useQueryClient();
  const canManage = useCan("catalog:manage");
  const [q, setQ] = useState<string | undefined>();
  const [editing, setEditing] = useState<Category | null>(null);
  const [adding, setAdding] = useState<{ parentId: string | null } | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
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

  const create = useMutation({
    mutationFn: ({ name, parentId }: { name: string; parentId: string | null }) => createCategory(name, parentId),
    onSuccess: (c) => {
      qc.invalidateQueries({ queryKey: queryKeys.catalog.categories() });
      setAdding(null);
      toast.add({ title: `“${c.name}” created`, type: "success" });
    },
    onError: (e) => toast.add({ title: "Couldn't create", description: toApiError(e).display, type: "error" }),
  });
  const remove = useMutation({
    mutationFn: (c: Category) => deleteCategory(c.id),
    onSuccess: (_, c) => {
      qc.invalidateQueries({ queryKey: queryKeys.catalog.categories() });
      qc.invalidateQueries({ queryKey: ["catalog"] });
      setDeleting(null);
      toast.add({ title: `“${c.name}” deleted`, type: "success" });
    },
    onError: (e) => toast.add({ title: "Couldn't delete", description: toApiError(e).display, type: "error" }),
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
              <>
                <IconButton size="icon-sm" variant="ghost" label={`Add a subcategory to ${n.name}`} onClick={() => setAdding({ parentId: n.id })}>
                  <Plus className="size-3.5" />
                </IconButton>
                <IconButton size="icon-sm" variant="ghost" label={`Rename ${n.name}`} onClick={() => setEditing(n)}>
                  <Pencil className="size-3.5" />
                </IconButton>
                <IconButton
                  size="icon-sm"
                  variant="ghost"
                  label={`Delete ${n.name}`}
                  disabled={n.children.length > 0}
                  tooltip={n.children.length > 0 ? "Delete its subcategories first" : undefined}
                  onClick={() => setDeleting(n)}
                >
                  <Trash2 className="size-3.5" />
                </IconButton>
              </>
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
        description={`${data?.length ?? "…"} categories. Create your own tree, then fill it from Stores (default category) or Products (bulk).`}
        actions={
          canManage ? (
            <Button onClick={() => setAdding({ parentId: null })}>
              <Plus className="size-4" /> New category
            </Button>
          ) : undefined
        }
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
      {adding && (
        <NewCategoryDialog
          parentId={adding.parentId}
          categories={data ?? []}
          busy={create.isPending}
          onClose={() => setAdding(null)}
          onSave={(name, parentId) => create.mutate({ name, parentId })}
        />
      )}
      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Its products become uncategorized (they go back to their store&apos;s default category on the next sync), and
              stores using it as default lose it. This can&apos;t be undone.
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
