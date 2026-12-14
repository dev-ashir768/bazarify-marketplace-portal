"use client";

import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MailPlus, UserPlus } from "lucide-react";

import { OutlinedInput } from "@/components/shared/outlined-field";
import { SearchFilter, SelectFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { DataTable, type Column, type DataTableFilterApi } from "@/components/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { useCan, useSession } from "@/features/auth/hooks/use-session";
import { useUrlState } from "@/hooks/use-url-state";
import { toApiError } from "@/lib/api-error";
import { formatDateTime } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { inviteStaff, listRoles, listUsers, resendInvite, updateUser, type AdminUser, type Role } from "@/services/access.service";

const LIMIT = 50;

function RolePicker({ roles, selected, onToggle }: { roles: Role[]; selected: Set<string>; onToggle: (name: string) => void }) {
  return (
    <div className="grid gap-2">
      {roles.map((r) => (
        <label key={r.id} className="flex cursor-pointer items-start gap-2 rounded-lg p-2 ring-1 ring-border hover:bg-surface">
          <Checkbox checked={selected.has(r.name)} onCheckedChange={() => onToggle(r.name)} aria-label={r.name} />
          <span>
            <span className="text-sm font-medium">{r.name}</span>
            <span className="block text-xs text-ink-muted">
              {r.name === "super_admin" ? "Everything, including roles and menus" : r.name === "customer" ? "Website shopper (no portal access)" : `${r.permissions.length} permission${r.permissions.length === 1 ? "" : "s"}`}
            </span>
          </span>
        </label>
      ))}
    </div>
  );
}

function InviteDialog({ roles, onClose }: { roles: Role[]; onClose: () => void }) {
  const qc = useQueryClient();
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const invite = useMutation({
    mutationFn: inviteStaff,
    onSuccess: (u) => {
      qc.invalidateQueries({ queryKey: ["access", "users"] });
      toast.add({ title: "Invitation sent", description: `${u.email} gets an email to set a password (valid 7 days).`, type: "success" });
      onClose();
    },
    onError: (e) => toast.add({ title: "Couldn't invite", description: toApiError(e).fields[0]?.message ?? toApiError(e).display, type: "error" }),
  });
  const toggle = (n: string) => setPicked((s) => { const x = new Set(s); if (x.has(n)) x.delete(n); else x.add(n); return x; });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Invite a team member</DialogTitle>
          <DialogDescription>They get an email with a link to set their password. You can only give roles within your own access.</DialogDescription>
        </DialogHeader>
        <form
          id="invite-form"
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            invite.mutate({ email: String(f.get("email")).trim(), full_name: String(f.get("full_name")).trim() || null, roles: [...picked] });
          }}
        >
          <OutlinedInput label="Email" id="i-email" name="email" type="email" required autoComplete="off" />
          <OutlinedInput label="Full name" id="i-name" name="full_name" maxLength={200} />
          <div className="grid gap-1.5">
            <Label>Roles</Label>
            <RolePicker roles={roles.filter((r) => r.name !== "customer")} selected={picked} onToggle={toggle} />
          </div>
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="invite-form" disabled={invite.isPending || picked.size === 0}>Send invitation</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function UserSheet({ user, roles, onClose }: { user: AdminUser; roles: Role[]; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: me } = useSession();
  const canRoles = useCan("roles:manage");
  const [picked, setPicked] = useState(new Set(user.roles));
  const done = (title: string) => {
    qc.invalidateQueries({ queryKey: ["access", "users"] });
    toast.add({ title, type: "success" });
  };
  const onError = (e: unknown) => toast.add({ title: "Action failed", description: toApiError(e).display, type: "error" });
  const save = useMutation({ mutationFn: (body: Parameters<typeof updateUser>[1]) => updateUser(user.id, body), onSuccess: () => { done("User updated"); onClose(); }, onError });
  const resend = useMutation({ mutationFn: () => resendInvite(user.id), onSuccess: () => done("Set-password link sent"), onError });
  const toggle = (n: string) => setPicked((s) => { const x = new Set(s); if (x.has(n)) x.delete(n); else x.add(n); return x; });
  const self = me?.id === user.id;
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{user.full_name || user.email}</SheetTitle>
          <SheetDescription>
            {user.email} · joined {formatDateTime(user.created_at)}
          </SheetDescription>
        </SheetHeader>
        <div className="grid gap-5 px-4 pb-6">
          <div className="flex items-center justify-between rounded-lg bg-surface p-3">
            <div>
              <p className="text-sm font-medium">Active</p>
              <p className="text-xs text-ink-muted">Inactive users are signed out and can&apos;t sign in.</p>
            </div>
            <Switch checked={user.is_active} disabled={self || save.isPending} onCheckedChange={(v) => save.mutate({ is_active: v })} aria-label="Active" />
          </div>
          {canRoles && (
            <div className="grid gap-2">
              <Label>Roles</Label>
              <RolePicker roles={roles} selected={picked} onToggle={toggle} />
              <Button className="justify-self-start" disabled={save.isPending} onClick={() => save.mutate({ roles: [...picked] })}>
                Save roles
              </Button>
            </div>
          )}
          <div className="grid gap-1">
            <Button variant="outline" className="justify-self-start" disabled={resend.isPending || !user.is_active} onClick={() => resend.mutate()}>
              <MailPlus className="size-4" /> Email a set-password link
            </Button>
            <p className="text-xs text-ink-muted">For a lost first invite or a forgotten password. The link works for 7 days; older links stop working.</p>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function UsersView() {
  const url = useUrlState();
  const canRoles = useCan("roles:manage");
  const [inviting, setInviting] = useState(false);
  const [open, setOpen] = useState<AdminUser | null>(null);
  const filters = { q: url.get("q"), role: url.get("role"), limit: url.getLimit(LIMIT), offset: url.getNumber("offset", 0) };
  const users = useQuery({ queryKey: queryKeys.access.users(filters), queryFn: () => listUsers(filters), placeholderData: keepPreviousData });
  const roles = useQuery({ queryKey: queryKeys.access.roles(), queryFn: listRoles });
  const columns: Column<AdminUser>[] = [
    {
      key: "user",
      header: "User",
      cell: (u) => (
        <div>
          <p className="font-medium">{u.full_name || "—"}</p>
          <p className="text-xs text-ink-muted">{u.email}</p>
        </div>
      ),
    },
    {
      key: "roles",
      header: "Roles",
      cell: (u) => (
        <span className="flex flex-wrap gap-1">
          {u.roles.map((r) => (
            <StatusBadge key={r} tone={r === "super_admin" ? "info" : r === "customer" ? "neutral" : "success"} label={r} />
          ))}
        </span>
      ),
    },
    { key: "status", header: "Status", cell: (u) => <StatusBadge status={u.is_active ? "active" : "inactive"} /> },
    { key: "joined", header: "Joined", cell: (u) => <span className="text-ink-muted">{formatDateTime(u.created_at)}</span> },
  ];
  const filterValues = { q: filters.q, role: filters.role };
  const renderFilters = (f: DataTableFilterApi) => (
    <>
      <SearchFilter value={f.values.q} onChange={(q) => f.set("q", q)} placeholder="Name or email" />
      <SelectFilter
        label="Role"
        allLabel="All roles"
        value={f.values.role}
        onChange={(role) => f.set("role", role)}
        options={(roles.data ?? []).map((r) => ({ value: r.name, label: r.name }))}
      />
    </>
  );

  return (
    <div>
      <PageHeader
        title="Users"
        description="Everyone with an account. Give staff roles to open the portal for them; customers shop on the website."
        actions={
          canRoles && (
            <Button onClick={() => setInviting(true)} disabled={!roles.data}>
              <UserPlus className="size-4" /> Invite team member
            </Button>
          )
        }
      />
      {users.error ? (
        <QueryError error={users.error} onRetry={() => users.refetch()} />
      ) : (
        <DataTable
          persistKey="users"
          toolbar={renderFilters}
          filterValues={filterValues}
          onApplyFilters={(next) => url.set({ q: next.q, role: next.role })}
          columns={columns}
          data={users.data?.items}
          getRowId={(u) => u.id}
          onRowClick={setOpen}
          emptyMessage="No users match."
          isLoading={users.isLoading}
          isFetching={users.isFetching}
          onRefetch={() => users.refetch()}
          activeFilterCount={[filters.q, filters.role].filter(Boolean).length}
          pagination={{ total: users.data?.total, limit: filters.limit, offset: filters.offset, onOffset: (offset) => url.set({ offset }, { resetOffset: false }), onLimit: (limit) => url.set({ limit }) }}
        />
      )}
      {inviting && roles.data && <InviteDialog roles={roles.data} onClose={() => setInviting(false)} />}
      {open && roles.data && <UserSheet key={open.id} user={open} roles={roles.data} onClose={() => setOpen(null)} />}
    </div>
  );
}
