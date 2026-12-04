/**
 * Query key factory — every TanStack Query key comes from here so invalidation stays
 * consistent. Invalidate a whole domain with e.g. `queryKeys.orders.all`.
 */
export const queryKeys = {
  auth: {
    all: ["auth"] as const,
    session: () => ["auth", "session"] as const,
  },
  analytics: {
    all: ["analytics"] as const,
    overview: () => ["analytics", "overview"] as const,
    orders: (days: number) => ["analytics", "orders", days] as const,
    sync: (days: number) => ["analytics", "sync", days] as const,
    products: (days: number) => ["analytics", "products", days] as const,
    search: (days: number) => ["analytics", "search", days] as const,
    engagement: (days: number) => ["analytics", "engagement", days] as const,
    ranking: () => ["analytics", "ranking"] as const,
    images: () => ["analytics", "images"] as const,
    recs: (days: number) => ["analytics", "recs", days] as const,
  },
  orders: {
    all: ["orders"] as const,
    list: (filters: object) => ["orders", "list", filters] as const,
    detail: (id: string) => ["orders", "detail", id] as const,
    apiLogs: (vendorOrderId: string) => ["orders", "api-logs", vendorOrderId] as const,
    customer: (phone: string) => ["orders", "customer", phone] as const,
    performance: (days: number, providerId?: string) => ["orders", "performance", days, providerId] as const,
  },
  providers: {
    all: ["providers"] as const,
    list: () => ["providers", "list"] as const,
    detail: (id: string) => ["providers", "detail", id] as const,
    jobs: (filters: object) => ["providers", "jobs", filters] as const,
    job: (id: string) => ["providers", "job", id] as const,
    logs: (jobId: string, offset: number) => ["providers", "logs", jobId, offset] as const,
  },
  catalog: {
    all: ["catalog"] as const,
    products: (filters: object) => ["catalog", "products", filters] as const,
    product: (id: string) => ["catalog", "product", id] as const,
    mappings: (filters: object) => ["catalog", "mappings", filters] as const,
    offerHistory: (offerId: string) => ["catalog", "offer-history", offerId] as const,
    brands: () => ["catalog", "brands"] as const,
    categories: () => ["catalog", "categories"] as const,
    matches: (filters: object) => ["catalog", "matches", filters] as const,
    stores: (filters: object) => ["catalog", "stores", filters] as const,
    images: (filters: object) => ["catalog", "images", filters] as const,
  },
  reviews: {
    all: ["reviews"] as const,
    list: (filters: object) => ["reviews", "list", filters] as const,
    logs: (id: string) => ["reviews", "logs", id] as const,
    reports: (filters: object) => ["reviews", "reports", filters] as const,
  },
  ranking: {
    all: ["ranking"] as const,
    rules: () => ["ranking", "rules"] as const,
    explain: (productId: string) => ["ranking", "explain", productId] as const,
    ml: () => ["ranking", "ml"] as const,
    recs: () => ["ranking", "recs"] as const,
  },
  sources: {
    all: ["sources"] as const,
    list: () => ["sources", "list"] as const,
    vendors: (sourceId: string, filters: object) => ["sources", "vendors", sourceId, filters] as const,
    vendor: (sourceId: string, vendorId: string) => ["sources", "vendor", sourceId, vendorId] as const,
  },
} as const;
