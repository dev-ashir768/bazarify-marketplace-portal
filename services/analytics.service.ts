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
