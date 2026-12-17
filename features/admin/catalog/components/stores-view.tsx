"use client";

import { useMemo, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { FloatingSelect } from "@/components/shared/floating-select";
import { OutlinedInput, OutlinedTextarea } from "@/components/shared/outlined-field";
import { FilterBar, SearchFilter, SelectFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { DataTable, type Column, type DataTableFilterApi } from "@/components/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { Thumb } from "@/components/shared/thumb";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { useCan } from "@/features/auth/hooks/use-session";
import { useUrlState } from "@/hooks/use-url-state";
import { toApiError } from "@/lib/api-error";
import { queryKeys } from "@/lib/query-keys";
import { liveOptions } from "@/lib/filter-options";
import { listStores, updateStore, type AdminStore } from "@/services/catalog.service";
import { listProviders } from "@/services/providers.service";

import { useCategoryOptions } from "../hooks/use-category-options";
import { useCities } from "../hooks/use-cities";

const LIMIT = 50;

function StoreSheet({ store, onClose }: { store: AdminStore; onClose: () => void }) {
  const qc = useQueryClient();
  const canManage = useCan("catalog:manage");
  const { options: categoryOpts } = useCategoryOptions();
  const { cities, isLoading: citiesLoading, isError: citiesError } = useCities();
  const [categoryId, setCategoryId] = useState(store.default_category_id ?? "");
  const [city, setCity] = useState(store.city ?? "");
  const cityOptions = useMemo(() => {
    const list = [...cities];
    if (store.city && !list.includes(store.city)) list.unshift(store.city);
    return list;
  }, [cities, store.city]);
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
            for (const k of ["name", "description", "logo_url"] as const) {
              const v = String(f.get(k) ?? "").trim();
              if (v !== (store[k] ?? "")) body[k] = v || null;
            }
            const nextCity = city.trim();
            if (nextCity !== (store.city ?? "")) body.city = nextCity || null;
            // Always send category so a re-save re-applies it to uncategorized products + search.
            body.default_category_id = categoryId.trim() || null;
            if (!Object.keys(body).length) return toast.add({ title: "Nothing changed", type: "info" });
            save.mutate(body);
          }}
        >
          <fieldset disabled={!canManage} className="contents">
            <div className="grid gap-1.5">
              <FloatingSelect
                label="Default category"
                name="default_category_id"
                value={categoryId}
                onChange={(v) => setCategoryId(v ?? "")}
                options={categoryOpts}
                isClearable
                portalMenu
              />
              <p className="text-xs text-ink-muted">
                Its products without a category set by hand go here, now and on every sync. Leave empty for mixed stores and
                set categories from Products instead. Save again to re-apply if products are still missing under the category.
              </p>
            </div>
            <OutlinedInput label="Name" id="s-name" name="name" defaultValue={store.name} required maxLength={200} />
            <FloatingSelect
              label="City"
              name="city"
              value={city}
              onChange={(v) => setCity(v ?? "")}
              options={cityOptions}
              isClearable
              portalMenu
              isDisabled={!canManage || (citiesLoading && cityOptions.length === 0)}
              placeholder={citiesLoading ? "Loading cities…" : "Select city"}
              noOptionsText={
                citiesError
                  ? "Couldn't load cities. Refresh and try again."
                  : citiesLoading
                    ? "Loading cities…"
                    : "City not found"
              }
            />
            <OutlinedInput label="Logo URL" id="s-logo" name="logo_url" type="url" defaultValue={store.logo_url ?? ""} />
            <OutlinedTextarea label="Description" id="s-desc" name="description" defaultValue={store.description ?? ""} rows={4} maxLength={2000} />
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

function columnsFor(categoryLabel: (id: string | null | undefined) => string): Column<AdminStore>[] {
  return [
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
  { key: "category", header: "Default category", cell: (s) => categoryLabel(s.default_category_id) },
  { key: "edited", header: "Edited", cell: (s) => (s.locked_fields.length ? s.locked_fields.join(", ") : "—") },
  ];
}

export function StoresView() {
  const url = useUrlState();
  const [open, setOpen] = useState<AdminStore | null>(null);
  const filters = { q: url.get("q"), status: url.get("status"), provider_id: url.get("vendor"), limit: url.getLimit(LIMIT), offset: url.getNumber("offset", 0) };
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: queryKeys.catalog.stores(filters),
    queryFn: () => listStores(filters),
    placeholderData: keepPreviousData,
  });
  const providers = useQuery({ queryKey: queryKeys.providers.list(), queryFn: listProviders, staleTime: 5 * 60_000 });
  const { options: categoryOpts } = useCategoryOptions();
  const columns = useMemo(() => {
    const byId = new Map(categoryOpts.map((o) => [o.value, o.label]));
    return columnsFor((id) => (id ? (byId.get(id) ?? "…") : "—"));
  }, [categoryOpts]);
  const filterValues = { q: filters.q, status: filters.status, vendor: filters.provider_id };
  const renderFilters = (f: DataTableFilterApi) => (
    <>
      <SearchFilter value={f.values.q} onChange={(q) => f.set("q", q)} placeholder="Store name" />
      <SelectFilter
        label="Status"
        allLabel="All statuses"
        value={f.values.status}
        onChange={(status) => f.set("status", status)}
        options={[
          { value: "active", label: "Active" },
          { value: "hidden", label: "Hidden by admin" },
          { value: "closed", label: "Closed by vendor" },
        ]}
      />
      <SelectFilter
        label="Vendor"
        allLabel="All vendors"
        value={f.values.vendor}
        onChange={(vendor) => f.set("vendor", vendor)}
        options={liveOptions(providers.data, (p) => p.is_active, f.values.vendor)}
      />
    </>
  );

  return (
    <div>
      <PageHeader
        title="Stores"
        description="Sellers' storefronts inside vendors (shown as “sold by”). Give a single-category store a default category; hiding a store takes its products off the site."
      />
      {error ? (
        <>
          <FilterBar>
            {renderFilters({
              values: filterValues,
              set: (key, value) => url.set({ [key]: value }),
            })}
          </FilterBar>
          <QueryError error={error} onRetry={() => refetch()} />
        </>
      ) : (
        <DataTable
          persistKey="stores"
          toolbar={renderFilters}
          filterValues={filterValues}
          onApplyFilters={(next) => url.set({ q: next.q, status: next.status, vendor: next.vendor })}
          columns={columns}
          data={data?.items}
          getRowId={(s) => s.id}
          onRowClick={setOpen}
          emptyMessage="No stores."
          isLoading={isLoading}
          isFetching={isFetching}
          onRefetch={() => refetch()}
          activeFilterCount={[filters.q, filters.status, filters.provider_id].filter(Boolean).length}
          pagination={{ total: data?.total, limit: filters.limit, offset: filters.offset, onOffset: (offset) => url.set({ offset }, { resetOffset: false }), onLimit: (limit) => url.set({ limit }) }}
        />
      )}
      {open && <StoreSheet store={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
