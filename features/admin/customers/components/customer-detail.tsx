"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, LogOut, UserCheck, UserX } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { portalHref } from "@/config/routes";
import { useCan } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { formatDateTime, formatNumber, formatPrice, humanize, timeAgo } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { getCustomer, setCustomerActive, signCustomerOut } from "@/services/customers.service";

import { CustomerAvatar } from "./customer-avatar";
import { SignInMethods } from "./customers-list";

const CARD = "rounded-2xl border-0 shadow-sm ring-1 ring-border/60";

function Line({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-1 text-sm">
      <span className="text-ink-muted">{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}

/** "Chrome on macOS" from a user-agent string; falls back to the raw text. */
function device(ua: string | null | undefined) {
  if (!ua) return "Unknown device";
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : null;
  const os = /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Mac OS X/.test(ua) ? "macOS" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : null;
  return browser && os ? `${browser} on ${os}` : (browser ?? os ?? ua.slice(0, 40));
}

export function CustomerDetail({ id }: { id: string }) {
  const qc = useQueryClient();
  const canManage = useCan("customers:manage");
  const { data: c, isLoading, error, refetch } = useQuery({
    queryKey: queryKeys.customers.detail(id),
    queryFn: () => getCustomer(id),
  });
  const done = (title: string) => {
    void qc.invalidateQueries({ queryKey: queryKeys.customers.all });
    toast.add({ title, type: "success" });
  };
  const onError = (e: unknown) => toast.add({ title: "Action failed", description: toApiError(e).display, type: "error" });
  const toggle = useMutation({
    mutationFn: (active: boolean) => setCustomerActive(id, active),
    onSuccess: (_, active) => done(active ? "Account enabled" : "Account disabled and signed out"),
    onError,
  });
  const signOut = useMutation({ mutationFn: () => signCustomerOut(id), onSuccess: () => done("Signed out everywhere"), onError });

  const back = (
    <Link href={portalHref("/customers")} className="mb-3 inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ink">
      <ArrowLeft className="size-4" /> Customers
    </Link>
  );
  if (error) return <div>{back}<QueryError error={error} onRetry={() => refetch()} /></div>;
  if (isLoading || !c) {
    return (
      <div className="space-y-4">
        {back}
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div>
      {back}
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            <CustomerAvatar user={c} className="size-10 text-base" />
            {c.full_name || c.email}
            <StatusBadge tone={c.is_active ? "success" : "danger"} label={c.is_active ? "Active" : "Disabled"} />
          </span>
        }
        description={`Joined ${formatDateTime(c.created_at)} · last sign-in ${c.last_login_at ? timeAgo(c.last_login_at) : "never"}`}
        actions={
          canManage && (
            <>
              <Button variant="outline" disabled={signOut.isPending || c.sessions.length === 0} onClick={() => signOut.mutate()}>
                <LogOut className="size-4" /> Sign out everywhere
              </Button>
              {c.is_active ? (
                <AlertDialog>
                  <AlertDialogTrigger render={<Button variant="destructive" disabled={toggle.isPending} />}>
                    <UserX className="size-4" /> Disable account
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Disable this account?</AlertDialogTitle>
                      <AlertDialogDescription>
                        {c.email} is signed out on every device and can&apos;t sign in until you enable it again. Their orders stay as they are.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => toggle.mutate(false)}>Disable</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              ) : (
                <Button disabled={toggle.isPending} onClick={() => toggle.mutate(true)}>
                  <UserCheck className="size-4" /> Enable account
                </Button>
              )}
            </>
          )
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <Card className={CARD}>
            <CardHeader className="pb-1">
              <CardTitle className="text-base">Orders</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ["Orders", formatNumber(c.orders_count)],
                  ["Spent", formatPrice(c.total_spent)],
                  ["Delivered", formatNumber(c.delivered_count)],
                  ["Cancelled", formatNumber(c.cancelled_count)],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-lg bg-surface p-3">
                    <p className="text-xs text-ink-muted">{k}</p>
                    <p className="text-lg font-semibold">{v}</p>
                  </div>
                ))}
              </div>
              {c.guest_orders_with_same_phone > 0 && (
                <p className="mb-3 rounded-md bg-surface px-3 py-2 text-xs text-ink-muted">
                  {c.guest_orders_with_same_phone} more order{c.guest_orders_with_same_phone > 1 ? "s were" : " was"} placed as a guest with this phone number
                  and {c.guest_orders_with_same_phone > 1 ? "aren't" : "isn't"} linked to this account.
                </p>
              )}
              {c.recent_orders.length === 0 ? (
                <p className="py-4 text-center text-sm text-ink-muted">No orders on this account yet.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {c.recent_orders.map((o) => (
                    <li key={o.id}>
                      <Link href={`${portalHref("/orders")}/${o.id}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm hover:bg-surface/60">
                        <span className="font-medium">{o.number}</span>
                        <StatusBadge status={o.status} />
                        <span className="text-ink-muted">{o.city}</span>
                        <span className="text-ink-muted">{formatDateTime(o.created_at)}</span>
                        <span className="font-medium">{formatPrice(o.grand_total)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className={CARD}>
            <CardHeader className="pb-1">
              <CardTitle className="text-base">Staff activity on this account</CardTitle>
            </CardHeader>
            <CardContent>
              {c.history.length === 0 ? (
                <p className="py-2 text-sm text-ink-muted">Nothing yet. Disabling, enabling and sign-outs show up here.</p>
              ) : (
                <ol className="relative space-y-3 border-l border-border pl-4">
                  {c.history.map((h) => (
                    <li key={h.id} className="text-sm">
                      <span className="absolute -left-[5px] mt-1.5 size-2.5 rounded-full bg-brand/60" />
                      <p>
                        <span className="font-medium">{h.actor_email ?? "Unknown"}</span>{" "}
                        <span className="text-ink-muted">· {h.action.replace(/\{.*?\}/g, "").replace(/\/$/, "")}</span>
                        {h.changes && "is_active" in h.changes && (
                          <span> → {h.changes.is_active ? "enabled" : "disabled"}</span>
                        )}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {formatDateTime(h.created_at)}
                        {h.status_code >= 400 && ` · failed (${h.status_code})`}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className={CARD}>
            <CardHeader className="pb-1">
              <CardTitle className="text-base">Profile</CardTitle>
            </CardHeader>
            <CardContent>
              <Line label="Email" value={<span className="break-all">{c.email}</span>} />
              <Line label="Email verified" value={<StatusBadge tone={c.email_verified ? "success" : "warning"} label={c.email_verified ? "Yes" : "No"} />} />
              <Line label="Phone" value={c.phone ?? "—"} />
              <Line label="Signs in with" value={<SignInMethods c={c} />} />
              {c.identities.map((i) => (
                <p key={i.provider} className="mt-1 text-xs text-ink-muted">
                  {humanize(i.provider)} linked {formatDateTime(i.linked_at)}
                  {i.last_login_at && ` · last used ${timeAgo(i.last_login_at)}`}
                </p>
              ))}
            </CardContent>
          </Card>

          <Card className={CARD}>
            <CardHeader className="pb-1">
              <CardTitle className="text-base">Signed in on</CardTitle>
            </CardHeader>
            <CardContent>
              {c.sessions.length === 0 ? (
                <p className="text-sm text-ink-muted">No active sessions.</p>
              ) : (
                <ul className="space-y-2">
                  {c.sessions.map((s, i) => (
                    <li key={i} className="text-sm">
                      <p className="font-medium">{device(s.user_agent)}</p>
                      <p className="text-xs text-ink-muted">
                        {s.ip ?? "unknown IP"} · since {formatDateTime(s.signed_in_at)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className={CARD}>
            <CardHeader className="pb-1">
              <CardTitle className="text-base">Saved addresses</CardTitle>
            </CardHeader>
            <CardContent>
              {c.addresses.length === 0 ? (
                <p className="text-sm text-ink-muted">None saved.</p>
              ) : (
                <ul className="space-y-3">
                  {c.addresses.map((a) => (
                    <li key={a.id} className="text-sm">
                      <p className="flex items-center gap-2 font-medium">
                        {a.label || a.name}
                        {a.is_default && <StatusBadge tone="info" label="Default" />}
                      </p>
                      <p className="text-ink-muted">
                        {a.name} · {a.phone}
                      </p>
                      <p className="text-ink-muted">
                        {a.address_line}, {a.city}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
