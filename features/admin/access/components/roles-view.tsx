"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { hasPermission, useCan, useSession } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { humanize } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { createRole, deleteRole, listPermissions, listRoles, updateRole, type Permission, type Role } from "@/services/access.service";

const SYSTEM = new Set(["super_admin", "customer"]);

function groupPermissions(perms: Permission[]) {
  const groups = new Map<string, Permission[]>();
  for (const p of perms) {
    const area = p.code.split(":")[0];
    groups.set(area, [...(groups.get(area) ?? []), p]);
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
}

function RoleDialog({ role, permissions, onClose }: { role: Role | null; permissions: Permission[]; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: me } = useSession();
  const [picked, setPicked] = useState(new Set(role?.permissions.map((p) => p.code) ?? []));
  const save = useMutation({
    mutationFn: (name: string) =>
      role ? updateRole(role.id, { name: name !== role.name ? name : undefined, permission_codes: [...picked] }) : createRole({ name, permission_codes: [...picked] }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.access.roles() });
      qc.invalidateQueries({ queryKey: queryKeys.auth.session() }); // own menus may change
      toast.add({ title: role ? "Role saved" : "Role created", description: "Users with this role get the change on their next page load.", type: "success" });
      onClose();
    },
    onError: (e) => toast.add({ title: "Couldn't save", description: toApiError(e).fields[0]?.message ?? toApiError(e).display, type: "error" }),
  });
  const toggle = (c: string) => setPicked((s) => { const x = new Set(s); if (x.has(c)) x.delete(c); else x.add(c); return x; });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{role ? `Edit role “${role.name}”` : "New role"}</DialogTitle>
          <DialogDescription>Menus follow permissions: ticking a permission shows its sections to this role. Greyed out = you don&apos;t have it yourself.</DialogDescription>
        </DialogHeader>
        <form
          id="role-form"
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(String(new FormData(e.currentTarget).get("name")).trim());
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor="role-name">Name</Label>
            <Input id="role-name" name="name" defaultValue={role?.name ?? ""} required pattern="^[a-z][a-z0-9_]{2,49}$" placeholder="e.g. order_manager" />
            <p className="text-xs text-ink-muted">Lowercase letters, numbers and _ (3–50).</p>
          </div>
          {groupPermissions(permissions).map(([area, perms]) => (
            <fieldset key={area} className="grid gap-1.5">
              <legend className="mb-1 text-xs font-semibold tracking-wide text-ink-muted uppercase">{humanize(area)}</legend>
              {perms.map((p) => {
                const mine = hasPermission(me, p.code);
                return (
                  <label key={p.code} className={`flex items-start gap-2 rounded-md p-1.5 ${mine ? "cursor-pointer hover:bg-surface" : "opacity-50"}`}>
                    <Checkbox checked={picked.has(p.code)} disabled={!mine} onCheckedChange={() => toggle(p.code)} aria-label={p.code} />
                    <span>
                      <span className="text-sm font-medium">{p.code}</span>
                      {p.description && <span className="block text-xs text-ink-muted">{p.description}</span>}
                    </span>
                  </label>
                );
              })}
            </fieldset>
          ))}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="role-form" disabled={save.isPending}>Save role</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function RolesView() {
  const qc = useQueryClient();
  const canManage = useCan("roles:manage");
  const [editing, setEditing] = useState<Role | null | "new">(null);
  const [deleting, setDeleting] = useState<Role | null>(null);
  const roles = useQuery({ queryKey: queryKeys.access.roles(), queryFn: listRoles });
  const permissions = useQuery({ queryKey: queryKeys.access.permissions(), queryFn: listPermissions });
  const remove = useMutation({
    mutationFn: (r: Role) => deleteRole(r.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.access.roles() });
      toast.add({ title: "Role deleted", type: "success" });
      setDeleting(null);
    },
    onError: (e) => toast.add({ title: "Couldn't delete", description: toApiError(e).display, type: "error" }),
  });
  const sorted = useMemo(() => [...(roles.data ?? [])].sort((a, b) => Number(SYSTEM.has(b.name)) - Number(SYSTEM.has(a.name)) || a.name.localeCompare(b.name)), [roles.data]);
  const totalPerms = permissions.data?.length ?? 0;

  return (
    <div>
      <PageHeader
        title="Roles & permissions"
        description="super_admin has everything and can't be changed. Create roles like admin or PM and choose exactly what they can do."
        actions={
          canManage && (
            <Button onClick={() => setEditing("new")} disabled={!permissions.data}>
              <Plus className="size-4" /> New role
            </Button>
          )
        }
      />
      {roles.error && <QueryError error={roles.error} onRetry={() => roles.refetch()} />}
      {roles.isLoading && <Skeleton className="h-48 w-full" />}
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {sorted.map((r) => {
          const system = SYSTEM.has(r.name);
          return (
            <Card key={r.id} className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
              <CardHeader className="flex flex-row items-start justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    {r.name} {system && <StatusBadge tone="info" label="Built in" />}
                  </CardTitle>
                  <CardDescription>
                    {r.name === "super_admin"
                      ? `All ${totalPerms} permissions, always`
                      : r.name === "customer"
                        ? "Website shoppers: no portal access"
                        : `${r.permissions.length} of ${totalPerms} permissions`}
                  </CardDescription>
                </div>
                {canManage && !system && (
                  <span className="flex">
                    <Button size="icon-sm" variant="ghost" aria-label={`Edit ${r.name}`} onClick={() => setEditing(r)}>
                      <Pencil className="size-4" />
                    </Button>
                    <Button size="icon-sm" variant="ghost" aria-label={`Delete ${r.name}`} onClick={() => setDeleting(r)}>
                      <Trash2 className="size-4" />
                    </Button>
                  </span>
                )}
              </CardHeader>
              {!system && (
                <CardContent className="flex flex-wrap gap-1">
                  {r.permissions.length === 0 && <span className="text-xs text-ink-muted">No permissions yet.</span>}
                  {r.permissions.map((p) => (
                    <StatusBadge key={p.code} tone="neutral" label={p.code} />
                  ))}
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>
      {editing && permissions.data && <RoleDialog role={editing === "new" ? null : editing} permissions={permissions.data} onClose={() => setEditing(null)} />}
      {deleting && (
        <Dialog open onOpenChange={(o) => !o && setDeleting(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Delete role “{deleting.name}”?</DialogTitle>
              <DialogDescription>Users with this role lose its access immediately. This can&apos;t be undone.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
              <Button variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate(deleting)}>Delete role</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
