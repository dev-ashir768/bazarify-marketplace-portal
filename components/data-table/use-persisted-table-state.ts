"use client";

import { useEffect, useMemo } from "react";
import type { Updater } from "@tanstack/react-table";

import {
  createDefaultDataTableUiState,
  reconcileDataTableState,
  useDataTableStore,
  type DataTableUiState,
} from "./data-table-store";

export function usePersistedTableState(
  persistKey: string | undefined,
  columnOrder: string[],
) {
  const hasHydrated = useDataTableStore((state) => state.hasHydrated);
  const stored = useDataTableStore((state) =>
    persistKey ? state.tables[persistKey] : undefined,
  );
  const updateSlice = useDataTableStore((state) => state.updateSlice);
  const setHasHydrated = useDataTableStore((state) => state.setHasHydrated);

  const defaults = useMemo(
    () => createDefaultDataTableUiState(columnOrder),
    [columnOrder],
  );

  useEffect(() => {
    const finish = () => setHasHydrated(true);
    if (useDataTableStore.persist.hasHydrated()) {
      finish();
      return;
    }
    return useDataTableStore.persist.onFinishHydration(finish);
  }, [setHasHydrated]);

  const state = useMemo(() => {
    if (!persistKey || !hasHydrated) return defaults;
    return reconcileDataTableState(stored, defaults);
  }, [persistKey, hasHydrated, stored, defaults]);

  const bind = <K extends keyof DataTableUiState>(key: K) => {
    return (updater: Updater<DataTableUiState[K]>) => {
      if (!persistKey) return;
      updateSlice(persistKey, key, updater, defaults);
    };
  };

  return {
    enabled: Boolean(persistKey),
    state,
    defaults,
    handlers: {
      onColumnPinningChange: bind("columnPinning"),
      onColumnFiltersChange: bind("columnFilters"),
      onColumnVisibilityChange: bind("columnVisibility"),
      onColumnOrderChange: bind("columnOrder"),
      onColumnSizingChange: bind("columnSizing"),
      onSortingChange: bind("sorting"),
      onPaginationChange: bind("pagination"),
      onGlobalFilterChange: bind("globalFilter"),
    },
  };
}
