"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * Filters/paging kept in the URL (shareable, survives reload, back button works).
 * Components using this must render inside <Suspense> (useSearchParams).
 */
export function useUrlState() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const get = useCallback((key: string) => params.get(key) ?? undefined, [params]);
  const getNumber = useCallback(
    (key: string, fallback: number) => {
      const v = Number(params.get(key));
      return Number.isFinite(v) && params.has(key) ? v : fallback;
    },
    [params],
  );

  /** Set several keys at once; empty/undefined removes a key. Changing a filter resets paging. */
  const set = useCallback(
    (updates: Record<string, string | number | undefined | null>, { resetOffset = true } = {}) => {
      const next = new URLSearchParams(params.toString());
      for (const [k, v] of Object.entries(updates)) {
        if (v === undefined || v === null || v === "") next.delete(k);
        else next.set(k, String(v));
      }
      if (resetOffset && !("offset" in updates)) next.delete("offset");
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  /** Page size from `?limit=` (1–200), else `fallback`. */
  const getLimit = useCallback(
    (fallback: number) => {
      const v = Math.trunc(Number(params.get("limit")));
      return params.has("limit") && v >= 1 && v <= 200 ? v : fallback;
    },
    [params],
  );

  return { get, getNumber, getLimit, set };
}
