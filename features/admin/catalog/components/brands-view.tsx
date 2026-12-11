"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { GitMerge, Pencil } from "lucide-react";

import { FloatingSelect } from "@/components/shared/floating-select";
import { SearchFilter } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { QueryError } from "@/components/shared/query-error";
import { DataTable, type Column } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { portalHref } from "@/config/routes";
import { useCan } from "@/features/auth/hooks/use-session";
import { toApiError } from "@/lib/api-error";
import { queryKeys } from "@/lib/query-keys";
import { listBrands, mergeBrand, renameBrand, type Brand } from "@/services/catalog.service";

import { RenameDialog } from "./rename-dialog";
import { IconButton } from "@/components/shared/icon-button";

function MergeDialog({ brand, brands, onClose }: { brand: Brand; brands: Brand[]; onClose: () => void }) {
  const qc = useQueryClient();
  const [into, setInto] = useState("");
  const merge = useMutation({
    mutationFn: () => mergeBrand(brand.id, into),
    onSuccess: (target) => {
      qc.invalidateQueries({ queryKey: queryKeys.catalog.all });
      toast.add({ title: `Merged into ${target.name}`, type: "success" });
      onClose();
    },
    onError: (e) => toast.add({ title: "Couldn't merge", description: toApiError(e).display, type: "error" }),
  });
  // Type to search; every other brand is a possible target.
  const options = brands.filter((b) => b.id !== brand.id).map((b) => ({ value: b.id, label: b.name }));
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Merge “{brand.name}”</DialogTitle>
          <DialogDescription>
            Its products move to the brand you pick, and “{brand.name}” is removed. Use it for duplicates like “Nike” and “NIKE Inc”.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          <FloatingSelect
            label="Merge into"
            name="merge-into"
            value={into}
            onChange={(v) => setInto(v ?? "")}
            options={options}
            isSearchable
            placeholder="Type a brand name…"
            noOptionsText="No brand matches"
          />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button variant="destructive" disabled={!into || merge.isPending} onClick={() => merge.mutate()}>
            Merge
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function BrandsView() {
  const qc = useQueryClient();
  const canManage = useCan("catalog:manage");
  const [q, setQ] = useState<string | undefined>();
  const [editing, setEditing] = useState<Brand | null>(null);
  const [merging, setMerging] = useState<Brand | null>(null);
  const { data, isLoading, error, refetch } = useQuery({ queryKey: queryKeys.catalog.brands(), queryFn: listBrands });
  const rename = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => renameBrand(id, name),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.catalog.brands() });
      setEditing(null);
      toast.add({ title: "Brand renamed", type: "success" });
    },
    onError: (e) => toast.add({ title: "Couldn't rename", description: toApiError(e).display, type: "error" }),
  });
  const rows = useMemo(
    () => (data ?? []).filter((b) => !q || b.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name)),
    [data, q],
  );

  const columns: Column<Brand>[] = [
    { key: "name", header: "Brand", cell: (b) => <span className="font-medium">{b.name}</span> },
    { key: "slug", header: "Slug", cell: (b) => <span className="text-ink-muted">{b.slug}</span> },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (b) => (
        <span className="inline-flex gap-1">
          <Button size="sm" variant="ghost" nativeButton={false} render={<Link href={`${portalHref("/catalog/products")}?q=${encodeURIComponent(b.name)}`} />}>
            Products
          </Button>
          {canManage && (
            <>
              <IconButton size="icon-sm" variant="ghost" label={`Rename ${b.name}`} onClick={() => setEditing(b)}>
                <Pencil className="size-3.5" />
              </IconButton>
              <IconButton size="icon-sm" variant="ghost" label={`Merge ${b.name}`} onClick={() => setMerging(b)}>
                <GitMerge className="size-3.5" />
              </IconButton>
            </>
          )}
        </span>
      ),
    },
  ];

  return (
    <div>
      <PageHeader title="Brands" description={`${data?.length ?? "…"} brands found in vendor data. Merge duplicates and fix spelling here.`} />
      <div className="mb-3">
        <SearchFilter value={q} onChange={setQ} placeholder="Find a brand" />
      </div>
      {error ? (
        <QueryError error={error} onRetry={() => refetch()} />
      ) : (
        <DataTable
          persistKey="brands"
          columns={columns}
          data={rows.slice(0, 500)}
          getRowId={(b) => b.id}
          emptyMessage="No brands."
          isLoading={isLoading}
        />
      )}
      {rows.length > 500 && <p className="mt-2 text-xs text-ink-muted">Showing 500 of {rows.length}. Search to narrow down.</p>}
      {editing && (
        <RenameDialog
          open
          title="Rename brand"
          value={editing.name}
          busy={rename.isPending}
          onOpenChange={(o) => !o && setEditing(null)}
          onSave={(name) => rename.mutate({ id: editing.id, name })}
        />
      )}
      {merging && data && <MergeDialog brand={merging} brands={data} onClose={() => setMerging(null)} />}
    </div>
  );
}
