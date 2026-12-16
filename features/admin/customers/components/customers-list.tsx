"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { DataTable, type Column, type DataTableFilterApi } from "@/components/data-table";
import { FilterBar, SearchFilter, SelectFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { StatusBadge } from "@/components/shared/status-badge";
import { portalHref } from "@/config/routes";
import { useUrlState } from "@/hooks/use-url-state";
import { formatDay, formatNumber, formatPrice, timeAgo } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { listCustomers, type CustomerListItem } from "@/services/customers.service";

import { CustomerAvatar } from "./customer-avatar";

const LIMIT = 25;

export function SignInMethods({ c }: { c: Pick<CustomerListItem, "providers" | "has_password"> }) {
  return (
    <span className="flex flex-wrap gap-1">
      {c.providers.includes("google") && <StatusBadge tone="info" label="Google" />}
      {c.has_password && <StatusBadge tone="neutral" label="Password" />}
    </span>
  );
}

const columns: Column<CustomerListItem>[] = [
  {
    key: "customer",
    header: "Customer",
    cell: (c) => (
      <div className="flex min-w-0 items-center gap-3">
        <CustomerAvatar user={c} />
        <div className="min-w-0">
          <p className="truncate font-medium">{c.full_name || c.email}</p>
          {c.full_name && <p className="truncate text-xs text-ink-muted">{c.email}</p>}
        </div>
      </div>
    ),
  },
  { key: "phone", header: "Phone", cell: (c) => c.phone ?? <span className="text-ink-muted">—</span> },
  { key: "signin", header: "Signs in with", cell: (c) => <SignInMethods c={c} /> },
  { key: "orders", header: "Orders", align: "right", cell: (c) => formatNumber(c.orders_count) },
  { key: "spent", header: "Spent", align: "right", cell: (c) => formatPrice(c.total_spent) },
  {
    key: "login",
    header: "Last sign-in",
    cell: (c) => <span className="text-ink-muted">{c.last_login_at ? timeAgo(c.last_login_at) : "Never"}</span>,
  },
  { key: "joined", header: "Joined", cell: (c) => <span className="text-ink-muted">{formatDay(c.created_at)}</span> },
  {
    key: "status",
    header: "Status",
    cell: (c) => <StatusBadge tone={c.is_active ? "success" : "danger"} label={c.is_active ? "Active" : "Disabled"} />,
  },
];

export function CustomersList() {
  const url = useUrlState();
  const filters = {
    q: url.get("q"),
    state: url.get("state"),
    signup: url.get("signup"),
    sort: url.get("sort") ?? "newest",
    limit: url.getLimit(LIMIT),
    offset: url.getNumber("offset", 0),
  };
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: queryKeys.customers.list(filters),
    queryFn: () => listCustomers(filters),
    placeholderData: keepPreviousData,
  });

  const filterValues = { q: filters.q, state: filters.state, signup: filters.signup, sort: filters.sort };
  const renderFilters = (f: DataTableFilterApi) => (
    <>
      <SearchFilter value={f.values.q} onChange={(q) => f.set("q", q)} placeholder="Name, email or phone" />
      <SelectFilter
        label="Status"
        allLabel="All statuses"
        value={f.values.state}
        onChange={(v) => f.set("state", v)}
        options={[
          { value: "active", label: "Active" },
          { value: "disabled", label: "Disabled" },
        ]}
      />
      <SelectFilter
        label="Signed up with"
        allLabel="Any method"
        value={f.values.signup}
        onChange={(v) => f.set("signup", v)}
        options={[
          { value: "google", label: "Google" },
          { value: "password", label: "Email & password" },
        ]}
      />
      <SelectFilter
        label="Sort by"
        allLabel="Newest"
        value={f.values.sort === "newest" ? undefined : (f.values.sort ?? undefined)}
        onChange={(v) => f.set("sort", v)}
        options={[
          { value: "spent", label: "Most spent" },
          { value: "orders", label: "Most orders" },
        ]}
      />
    </>
  );
  const active = [filters.q, filters.state, filters.signup, filters.sort !== "newest" && filters.sort].filter(Boolean).length;

  return (
    <div>
      <PageHeader title="Customers" description="Shoppers with an account. Guest checkouts appear only under Orders." />
      {error ? (
        <>
          <FilterBar>{renderFilters({ values: filterValues, set: (key, value) => url.set({ [key]: value }) })}</FilterBar>
          <QueryError error={error} onRetry={() => refetch()} />
        </>
      ) : (
        <DataTable
          persistKey="customers"
          toolbar={renderFilters}
          filterValues={filterValues}
          onApplyFilters={(next) => url.set({ q: next.q, state: next.state, signup: next.signup, sort: next.sort })}
          columns={columns}
          data={data?.items}
          getRowId={(c) => c.id}
          rowHref={(c) => `${portalHref("/customers")}/${c.id}`}
          emptyMessage={active ? "No customers match these filters." : "No customers yet."}
          isLoading={isLoading}
          isFetching={isFetching}
          onRefetch={() => refetch()}
          activeFilterCount={active}
          pagination={{
            total: data?.total,
            limit: filters.limit,
            offset: filters.offset,
            onOffset: (offset) => url.set({ offset }, { resetOffset: false }),
            onLimit: (limit) => url.set({ limit }),
          }}
        />
      )}
    </div>
  );
}
