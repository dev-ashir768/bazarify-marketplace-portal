import { apiClient } from "@/lib/api-client";

/** GET /admin/analytics — operational overview (counts are numbers, money is a decimal string). */
export type Overview = {
  active_products: number;
  inactive_products: number;
  active_offers: number;
  active_providers: number;
  pending_matches: number;
  pending_reviews: number;
  open_reports: number;
  failed_syncs_24h: number;
  broken_images: number;
  visitors_24h: number;
  searches_24h: number;
  orders_24h: number;
  order_value_24h: string | number;
  orders_needing_action: number;
};

export type OrdersAnalytics = {
  days: number;
  orders: number;
  order_value: number;
  average_order_value: number;
  series: { day: string; orders: number; order_value: string | number; delivered: number; cancelled: number }[];
  by_status: { status: string; orders: number; value: string | number }[];
};

export type SyncHealth = {
  provider_id: string;
  name: string;
  is_active: boolean;
  last_full_sync_at: string | null;
  jobs: number;
  succeeded: number;
  failed: number;
  success_rate_pct: number | null;
  avg_duration_s: number | null;
  items_seen: number;
  last_error: string | null;
};

export async function getOverview() {
  return (await apiClient.get<Overview>("/admin/analytics")).data;
}
export async function getOrdersAnalytics(days: number) {
  return (await apiClient.get<OrdersAnalytics>("/admin/analytics/orders", { params: { days } })).data;
}
export async function getSyncHealth(days: number) {
  return (await apiClient.get<SyncHealth[]>("/admin/analytics/sync", { params: { days } })).data;
}

type Named = { id: string; title: string; slug?: string; value?: number };
export type ProductAnalytics = {
  most_viewed: Named[];
  most_added_to_cart: Named[];
  most_wishlisted: Named[];
  best_view_to_cart: { id: string; title: string; views: number; carts: number; conversion_pct: number }[];
  popular_categories: { category: string; views: number; carts: number }[];
};
export type SearchAnalytics = {
  searches: number;
  click_through_pct: number;
  daily: { day: string; searches: number }[];
  top_queries: { query: string; searches: number; avg_results: number }[];
  zero_result_queries: { query: string; searches: number }[];
};
export type EngagementDay = { day: string; views: number; clicks: number; carts: number; wishlists: number; purchases: number; visitors: number };
export type RankingAnalytics = {
  score_distribution: { bucket: number; from_score: number; products: number }[];
  average_factors: { factor: string; avg: number }[];
  products_per_rule: { rule: string; products: number; avg_score: number }[];
  biggest_movers_7d: { id: string; title: string; from_score: number; to_score: number; change: number }[];
};
export type ImageAnalytics = {
  by_quality: { quality_status: string; images: number }[];
  by_processing: { processing_status: string; images: number }[];
  recent_failures: { id: string; product_id: string; quality_status: string; error_message: string | null }[];
  [k: string]: unknown;
};
export type RecAnalytics = { kind: string; clicks: number; carts_after_click: number }[];

export async function getProductAnalytics(days: number) {
  return (await apiClient.get<ProductAnalytics>("/admin/analytics/products", { params: { days, limit: 10 } })).data;
}
export async function getSearchAnalytics(days: number) {
  return (await apiClient.get<SearchAnalytics>("/admin/analytics/search", { params: { days, limit: 15 } })).data;
}
export async function getEngagement(days: number) {
  return (await apiClient.get<EngagementDay[]>("/admin/analytics/engagement", { params: { days } })).data;
}
export async function getRankingAnalytics() {
  return (await apiClient.get<RankingAnalytics>("/admin/analytics/ranking", { params: { limit: 10 } })).data;
}
export async function getImageAnalytics() {
  return (await apiClient.get<ImageAnalytics>("/admin/analytics/images")).data;
}
export async function getRecAnalytics(days: number) {
  return (await apiClient.get<RecAnalytics>("/admin/analytics/recommendations", { params: { days } })).data;
}
