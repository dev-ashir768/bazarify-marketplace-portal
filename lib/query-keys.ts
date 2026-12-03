/**
 * Query key factory — every TanStack Query key comes from here so
 * invalidation stays consistent once the API is connected.
 */
export const queryKeys = {
  auth: {
    all: ["auth"] as const,
    session: () => ["auth", "session"] as const,
  },
  products: {
    all: ["products"] as const,
    list: (filters: Record<string, unknown> = {}) =>
      ["products", "list", filters] as const,
    detail: (id: string) => ["products", "detail", id] as const,
  },
  orders: {
    all: ["orders"] as const,
    list: (filters: Record<string, unknown> = {}) =>
      ["orders", "list", filters] as const,
    detail: (id: string) => ["orders", "detail", id] as const,
  },
  vendors: {
    all: ["vendors"] as const,
    list: (filters: Record<string, unknown> = {}) =>
      ["vendors", "list", filters] as const,
    detail: (id: string) => ["vendors", "detail", id] as const,
  },
  stores: {
    all: ["stores"] as const,
    detail: (id: string) => ["stores", "detail", id] as const,
  },
  customers: {
    all: ["customers"] as const,
    list: (filters: Record<string, unknown> = {}) =>
      ["customers", "list", filters] as const,
    detail: (id: string) => ["customers", "detail", id] as const,
  },
  analytics: {
    all: ["analytics"] as const,
    overview: (range: string = "7d") => ["analytics", "overview", range] as const,
  },
} as const;
