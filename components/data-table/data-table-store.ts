"use client";

import type {
  ColumnFiltersState,
  ColumnOrderState,
  ColumnPinningState,
  ColumnSizingState,
  ColumnVisibilityState,
  PaginationState,
  SortingState,
  Updater,
} from "@tanstack/react-table";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type DataTableUiState = {
  columnPinning: ColumnPinningState;
  columnFilters: ColumnFiltersState;
  columnVisibility: ColumnVisibilityState;
  columnOrder: ColumnOrderState;
  columnSizing: ColumnSizingState;
  sorting: SortingState;
  pagination: PaginationState;
  globalFilter: string;
};

type DataTableStore = {
  tables: Record<string, DataTableUiState>;
  hasHydrated: boolean;
  setHasHydrated: (value: boolean) => void;
  updateSlice: <K extends keyof DataTableUiState>(
    tableId: string,
    key: K,
    updater: Updater<DataTableUiState[K]>,
    fallback: DataTableUiState,
  ) => void;
  resetTable: (tableId: string, fallback: DataTableUiState) => void;
};

function applyUpdater<T>(updater: Updater<T>, current: T): T {
  return typeof updater === "function"
    ? (updater as (old: T) => T)(current)
    : updater;
}

export function createDefaultDataTableUiState(
  columnOrder: ColumnOrderState = [],
): DataTableUiState {
  return {
    columnPinning: { start: ["select"], end: [] },
    columnFilters: [],
    columnVisibility: {},
    columnOrder,
    columnSizing: {},
    sorting: [],
    pagination: { pageIndex: 0, pageSize: 20 },
    globalFilter: "",
  };
}

export function reconcileDataTableState(
  stored: DataTableUiState | undefined,
  defaults: DataTableUiState,
): DataTableUiState {
  if (!stored) return defaults;

  const known = new Set(defaults.columnOrder);
  const keptOrder = (stored.columnOrder ?? []).filter((id) => known.has(id));
  const missing = defaults.columnOrder.filter((id) => !keptOrder.includes(id));
  const columnOrder = keptOrder.length || missing.length
    ? [...keptOrder, ...missing]
    : defaults.columnOrder;

  const start = (stored.columnPinning?.start ?? []).filter(
    (id) => id !== "select" && known.has(id),
  );
  const end = (stored.columnPinning?.end ?? []).filter((id) => known.has(id));

  return {
    ...defaults,
    ...stored,
    columnOrder,
    columnPinning: {
      start: ["select", ...start],
      end,
    },
    pagination: {
      pageIndex: stored.pagination?.pageIndex ?? defaults.pagination.pageIndex,
      pageSize: stored.pagination?.pageSize ?? defaults.pagination.pageSize,
    },
    globalFilter: stored.globalFilter ?? "",
  };
}

export const useDataTableStore = create<DataTableStore>()(
  persist(
    (set, get) => ({
      tables: {},
      hasHydrated: false,
      setHasHydrated: (value) => set({ hasHydrated: value }),
      updateSlice: (tableId, key, updater, fallback) => {
        const current = reconcileDataTableState(get().tables[tableId], fallback);
        const nextValue = applyUpdater(updater, current[key]);
        set((state) => ({
          tables: {
            ...state.tables,
            [tableId]: {
              ...current,
              [key]: nextValue,
            },
          },
        }));
      },
      resetTable: (tableId, fallback) =>
        set((state) => ({
          tables: {
            ...state.tables,
            [tableId]: fallback,
          },
        })),
    }),
    {
      name: "bazarify-data-tables",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ tables: state.tables }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
