"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import { listCategories, type Category } from "@/services/catalog.service";

/** "Fashion › Watches" (names, not slugs), sorted like a tree. */
export function categoryOptions(items: Pick<Category, "id" | "name" | "parent_id">[]) {
  const byId = new Map(items.map((c) => [c.id, c]));
  const label = (id: string): string => {
    const c = byId.get(id)!;
    return c.parent_id && byId.has(c.parent_id) ? `${label(c.parent_id)} › ${c.name}` : c.name;
  };
  return items
    .map((c) => ({ value: c.id, label: label(c.id) }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

/** Every category as select options ({ value: id, label: "Parent › Child" }). */
export function useCategoryOptions() {
  const categories = useQuery({ queryKey: queryKeys.catalog.categories(), queryFn: listCategories, staleTime: 10 * 60_000 });
  const options = useMemo(() => categoryOptions(categories.data ?? []), [categories.data]);
  return { options, categories };
}
