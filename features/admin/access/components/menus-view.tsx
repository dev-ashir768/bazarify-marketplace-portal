"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DynamicIcon, type IconName } from "lucide-react/dynamic";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { useCan } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { queryKeys } from "@/lib/query-keys";
import { createMenu, deleteMenu, listMenus, listPermissions, reorderMenus, updateMenu, type Menu } from "@/services/access.service";

const selectClass = "h-9 rounded-lg border border-border bg-background px-3 text-sm";

function flatten(nodes: Menu[], depth = 0): { node: Menu; depth: number }[] {
  return nodes.flatMap((n) => [{ node: n, depth }, ...flatten(n.children ?? [], depth + 1)]);
}

function useRefresh() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: queryKeys.access.menus() });
    qc.invalidateQueries({ queryKey: queryKeys.auth.session() }); // the sidebar
  };
}

function MenuDialog({ menu, parentId, all, onClose }: { menu: Menu | null; parentId: string | null; all: Menu[]; onClose: () => void }) {
  const refresh = useRefresh();
  const permissions = useQuery({ queryKey: queryKeys.access.permissions(), queryFn: listPermissions });
  const [icon, setIcon] = useState(menu?.icon ?? "");
  const save = useMutation({
    mutationFn: (f: FormData) => {
      const body = {
        key: String(f.get("key")).trim(),
        title: String(f.get("title")).trim(),
        icon: String(f.get("icon")).trim() || null,
        path: String(f.get("path")).trim() || null,
        permission_code: String(f.get("permission_code")) || null,
        parent_id: String(f.get("parent_id")) || null,
      };
      return menu ? updateMenu(menu.id, body) : createMenu({ ...body, sort_order: 999, is_active: true });
    },
    onSuccess: () => {
      refresh();
      toast.add({ title: menu ? "Menu item saved" : "Menu item added", type: "success" });
      onClose();
    },
    onError: (e) => toast.add({ title: "Couldn't save", description: toApiError(e).fields[0]?.message ?? toApiError(e).display, type: "error" }),
  });
  // A menu can't move under itself or its own children.
  const blocked = new Set(menu ? flatten([menu]).map((x) => x.node.id) : []);
  const parents = flatten(all).filter((x) => !blocked.has(x.node.id));
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{menu ? `Edit “${menu.title}”` : "Add menu item"}</DialogTitle>
          <DialogDescription>Leave the path empty for a group heading. Without a permission, every portal user sees it.</DialogDescription>
        </DialogHeader>
        <form id="menu-form" className="grid gap-3" onSubmit={(e) => { e.preventDefault(); save.mutate(new FormData(e.currentTarget)); }}>
          <div className="grid gap-1.5">
            <Label htmlFor="m-title">Title</Label>
            <Input id="m-title" name="title" defaultValue={menu?.title ?? ""} required maxLength={100} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="m-key">Key (stable id)</Label>
            <Input id="m-key" name="key" defaultValue={menu?.key ?? ""} required pattern="^[a-z][a-z0-9_.\-]{1,63}$" placeholder="e.g. marketing.coupons" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="m-path">Path</Label>
            <Input id="m-path" name="path" defaultValue={menu?.path ?? ""} pattern="^/.*" placeholder="/marketing/coupons (shown at /admin/marketing/coupons)" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="m-icon">Icon (lucide name)</Label>
            <div className="flex items-center gap-2">
              <Input id="m-icon" name="icon" value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="e.g. shopping-cart" />
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-border">
                {icon && <DynamicIcon name={icon as IconName} className="size-4" fallback={() => <span className="text-xs text-sale">?</span>} />}
              </span>
            </div>
            <a href="https://lucide.dev/icons" target="_blank" rel="noreferrer" className="text-xs text-brand">Browse icons</a>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="m-perm">Visible with permission</Label>
            <select id="m-perm" name="permission_code" defaultValue={menu?.permission_code ?? ""} className={selectClass}>
              <option value="">Everyone in the portal</option>
              {permissions.data?.map((p) => (
                <option key={p.code} value={p.code}>{p.code}</option>
              ))}
            </select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="m-parent">Inside</Label>
            <select id="m-parent" name="parent_id" defaultValue={(menu ? findParent(all, menu.id) : parentId) ?? ""} className={selectClass}>
              <option value="">Top level</option>
              {parents.map(({ node, depth }) => (
                <option key={node.id} value={node.id}>
                  {"— ".repeat(depth)}
                  {node.title}
                </option>
              ))}
            </select>
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="menu-form" disabled={save.isPending}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function findParent(nodes: Menu[], id: string, parent: string | null = null): string | null {
  for (const n of nodes) {
    if (n.id === id) return parent;
    const found = findParent(n.children ?? [], id, n.id);
    if (found !== null) return found;
  }
  return null;
}

export function MenusView() {
  const canManage = useCan("menus:manage");
  const refresh = useRefresh();
  const [editing, setEditing] = useState<{ menu: Menu | null; parentId: string | null } | null>(null);
  const [deleting, setDeleting] = useState<Menu | null>(null);
  const { data, isLoading, error, refetch } = useQuery({ queryKey: queryKeys.access.menus(), queryFn: listMenus });
  const onError = (e: unknown) => toast.add({ title: "Action failed", description: toApiError(e).display, type: "error" });
  const toggle = useMutation({ mutationFn: (m: Menu) => updateMenu(m.id, { is_active: !m.is_active }), onSuccess: refresh, onError });
  const move = useMutation({
    mutationFn: async ({ siblings, i, dir, parentId }: { siblings: Menu[]; i: number; dir: -1 | 1; parentId: string | null }) => {
      const order = [...siblings];
      [order[i], order[i + dir]] = [order[i + dir], order[i]];
      await reorderMenus(order.map((m, idx) => ({ id: m.id, parent_id: parentId, sort_order: (idx + 1) * 10 })));
    },
    onSuccess: refresh,
    onError,
  });
  const remove = useMutation({
    mutationFn: (m: Menu) => deleteMenu(m.id),
    onSuccess: () => { refresh(); setDeleting(null); toast.add({ title: "Menu item deleted", type: "success" }); },
    onError,
  });

  function Rows({ nodes, depth, parentId }: { nodes: Menu[]; depth: number; parentId: string | null }) {
    return (
      <>
        {nodes.map((n, i) => (
          <div key={n.id}>
            <div className="flex items-center gap-2 border-b border-border py-2 pr-2" style={{ paddingLeft: 12 + depth * 24 }}>
              <span className="flex size-7 shrink-0 items-center justify-center text-ink-muted">
                {n.icon && <DynamicIcon name={n.icon as IconName} className="size-4" fallback={() => <span />} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className={`text-sm ${n.path ? "" : "font-semibold"} ${n.is_active ? "" : "text-ink-muted line-through"}`}>{n.title}</p>
                <p className="truncate text-xs text-ink-muted">
                  {n.path ?? "group"} · {n.permission_code ?? "everyone"}
                </p>
              </div>
              {!n.is_active && <StatusBadge label="Hidden" />}
              {canManage && (
                <span className="flex shrink-0 items-center gap-0.5">
                  <Switch checked={n.is_active} onCheckedChange={() => toggle.mutate(n)} aria-label={`Show ${n.title}`} />
                  <Button size="icon-sm" variant="ghost" aria-label="Move up" disabled={i === 0 || move.isPending} onClick={() => move.mutate({ siblings: nodes, i, dir: -1, parentId })}>
                    <ArrowUp className="size-3.5" />
                  </Button>
                  <Button size="icon-sm" variant="ghost" aria-label="Move down" disabled={i === nodes.length - 1 || move.isPending} onClick={() => move.mutate({ siblings: nodes, i, dir: 1, parentId })}>
                    <ArrowDown className="size-3.5" />
                  </Button>
                  {!n.path && (
                    <Button size="icon-sm" variant="ghost" aria-label={`Add inside ${n.title}`} onClick={() => setEditing({ menu: null, parentId: n.id })}>
                      <Plus className="size-3.5" />
                    </Button>
                  )}
                  <Button size="icon-sm" variant="ghost" aria-label={`Edit ${n.title}`} onClick={() => setEditing({ menu: n, parentId })}>
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button size="icon-sm" variant="ghost" aria-label={`Delete ${n.title}`} onClick={() => setDeleting(n)}>
                    <Trash2 className="size-3.5" />
                  </Button>
                </span>
              )}
            </div>
            {(n.children ?? []).length > 0 && <Rows nodes={n.children ?? []} depth={depth + 1} parentId={n.id} />}
          </div>
        ))}
      </>
    );
  }

  return (
    <div>
      <PageHeader
        title="Menus"
        description="The portal sidebar. Each user sees only items whose permission they have; switch an item off to hide it for everyone."
        actions={
          canManage && (
            <Button onClick={() => setEditing({ menu: null, parentId: null })}>
              <Plus className="size-4" /> Add item
            </Button>
          )
        }
      />
      {error && <QueryError error={error} onRetry={() => refetch()} />}
      {isLoading && <Skeleton className="h-64 w-full" />}
      {data && (
        <div className="rounded-lg border border-border bg-background">
          <Rows nodes={data} depth={0} parentId={null} />
        </div>
      )}
      {editing && data && <MenuDialog menu={editing.menu} parentId={editing.parentId} all={data} onClose={() => setEditing(null)} />}
      {deleting && (
        <Dialog open onOpenChange={(o) => !o && setDeleting(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Delete “{deleting.title}”?</DialogTitle>
              <DialogDescription>
                {(deleting.children ?? []).length ? `Its ${deleting.children!.length} item(s) inside are deleted too. ` : ""}This can&apos;t be undone. To hide it instead, switch it off.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
              <Button variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate(deleting)}>Delete</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
