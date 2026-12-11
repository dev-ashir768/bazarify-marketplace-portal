"use client";

import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { FilterBar, SearchFilter, SelectFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { DataTable, type Column } from "@/components/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { Thumb } from "@/components/shared/thumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { useCan } from "@/features/auth/hooks/use-session";
import { useUrlState } from "@/hooks/use-url-state";
import { toApiError } from "@/lib/api-error";
import { queryKeys } from "@/lib/query-keys";
import { listStores, updateStore, type AdminStore } from "@/services/catalog.service";
import { listProviders } from "@/services/providers.service";

const LIMIT = 50;

function StoreSheet({ store, onClose }: { store: AdminStore; onClose: () => void }) {
  const qc = useQueryClient();
  const canManage = useCan("catalog:manage");
  const save = useMutation({
    mutationFn: (body: Parameters<typeof updateStore>[1]) => updateStore(store.id, body),
    onSuccess: (s) => {
      qc.invalidateQueries({ queryKey: ["catalog", "stores"] });
      qc.invalidateQueries({ queryKey: ["catalog", "products"] });
      toast.add({ title: s.status === "hidden" ? "Store hidden" : "Store saved", type: "success" });
      onClose();
    },
    onError: (e) => toast.add({ title: "Couldn't save", description: toApiError(e).display, type: "error" }),
  });
  const hidden = store.status === "hidden";
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{store.name}</SheetTitle>
          <SheetDescription>
            Edited fields are locked against vendor sync{store.locked_fields.length ? `: ${store.locked_fields.join(", ")}` : ""}.
          </SheetDescription>
        </SheetHeader>
        <form
          className="grid gap-4 px-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const body: Record<string, string | null> = {};
            for (const k of ["name", "city", "description", "logo_url"] as const) {
              const v = String(f.get(k) ?? "").trim();
              if (v !== (store[k] ?? "")) body[k] = v || null;
            }
            if (!Object.keys(body).length) return toast.add({ title: "Nothing changed", type: "info" });
            save.mutate(body);
          }}
        >
          <fieldset disabled={!canManage} className="contents">
            <div className="grid gap-1.5">
              <Label htmlFor="s-name">Name</Label>
              <Input id="s-name" name="name" defaultValue={store.name} required maxLength={200} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="s-city">City</Label>
              <Input id="s-city" name="city" defaultValue={store.city ?? ""} maxLength={80} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="s-logo">Logo URL</Label>
              <Input id="s-logo" name="logo_url" type="url" defaultValue={store.logo_url ?? ""} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="s-desc">Description</Label>
              <Textarea id="s-desc" name="description" defaultValue={store.description ?? ""} rows={4} maxLength={2000} />
            </div>
            {canManage && (
              <div className="flex flex-wrap gap-2 pb-6">
                <Button type="submit" disabled={save.isPending}>Save</Button>
                <Button type="button" variant={hidden ? "default" : "destructive"} disabled={save.isPending || store.status === "closed"} onClick={() => save.mutate({ hidden: !hidden })}>
                  {hidden ? "Show store again" : "Hide store and its products"}
                </Button>
              </div>
            )}
          </fieldset>
        </form>
      </SheetContent>
    </Sheet>
  );
}

const columns: Column<AdminStore>[] = [
  {
    key: "name",
    header: "Store",
    cell: (s) => (
      <div className="flex items-center gap-3">
        <Thumb src={s.logo_url} className="size-8" />
        <div>
          <p className="font-medium">{s.name}</p>
          <p className="text-xs text-ink-muted">{s.slug}</p>
        </div>
      </div>
    ),
  },
  { key: "city", header: "City", cell: (s) => s.city ?? "—" },
  { key: "status", header: "Status", cell: (s) => <StatusBadge status={s.status} /> },
  {
    key: "listed",
    header: "Vendor lists it",
    cell: (s) => <StatusBadge tone={s.listed_by_provider ? "success" : "neutral"} label={s.listed_by_provider ? "Yes" : "No"} />,
  },
  { key: "edited", header: "Edited", cell: (s) => (s.locked_fields.length ? s.locked_fields.join(", ") : "—") },
];

export function StoresView() {
  const url = useUrlState();
  const [open, setOpen] = useState<AdminStore | null>(null);
  const filters = { q: url.get("q"), status: url.get("status"), provider_id: url.get("vendor"), limit: LIMIT, offset: url.getNumber("offset", 0) };
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: queryKeys.catalog.stores(filters),
    queryFn: () => listStores(filters),
    placeholderData: keepPreviousData,
  });
  const providers = useQuery({ queryKey: queryKeys.providers.list(), queryFn: listProviders, staleTime: 5 * 60_000 });
  const filterControls = (
    <>
      <SearchFilter value={filters.q} onChange={(q) => url.set({ q })} placeholder="Store name" />
      <SelectFilter
        label="Status"
        allLabel="All statuses"
        value={filters.status}
        onChange={(status) => url.set({ status })}
        options={[
          { value: "active", label: "Active" },
          { value: "hidden", label: "Hidden by admin" },
          { value: "closed", label: "Closed by vendor" },
        ]}
      />
      <SelectFilter
        label="Vendor"
        allLabel="All vendors"
        value={filters.provider_id}
        onChange={(vendor) => url.set({ vendor })}
        options={(providers.data ?? []).map((p) => ({ value: p.id, label: p.name }))}
      />
    </>
  );

  return (
    <div>
      <PageHeader title="Stores" description="Sellers' storefronts inside vendors (shown as “sold by”). Hiding a store takes its products off the site." />
      {error ? (
        <>
          <FilterBar>{filterControls}</FilterBar>
          <QueryError error={error} onRetry={() => refetch()} />
        </>
      ) : (
        <DataTable
          persistKey="stores"
          toolbar={filterControls}
          columns={columns}
          data={data?.items}
          getRowId={(s) => s.id}
          onRowClick={setOpen}
          emptyMessage="No stores."
          isLoading={isLoading}
          isFetching={isFetching}
          pagination={{ total: data?.total, limit: LIMIT, offset: filters.offset, onOffset: (offset) => url.set({ offset }, { resetOffset: false }) }}
        />
      )}
      {open && <StoreSheet store={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
