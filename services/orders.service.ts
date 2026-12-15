import { apiClient } from "@/lib/api-client";
import type { Page, Schema } from "@/types";

export type OrderListItem = Schema<"AdminOrderListItem">;
export type AdminOrder = Schema<"AdminOrderOut">;
export type VendorPart = Schema<"AdminVendorPartOut">;
export type VendorApiLog = Schema<"VendorApiLogOut">;
export type OrderStatus = Schema<"OrderStatus">;
export type VendorOrderState = Schema<"VendorOrderState">;
export type CancelReason = Schema<"CancelReason">;

export type OrderFilters = {
  status?: string;
  provider_id?: string;
  q?: string;
  since?: string;
  until?: string;
  limit: number;
  offset: number;
};

export type CustomerHistory = {
  phone: string;
  orders: number;
  vendor_orders: number;
  delivered: number;
  cancelled: number;
  returned: number;
  failed: number;
  open: number;
  delivery_rate: number | null;
  cod_collected: string;
  cancel_reasons: Record<string, number>;
  accounts: number;
  first_order_at: string | null;
  last_order_at: string | null;
  flags: string[];
};

export type VendorPerformance = {
  provider_id: string;
  provider_name: string;
  vendor_orders: number;
  delivered: number;
  cancelled: number;
  returned: number;
  failed: number;
  open: number;
  acceptance_rate: number | null;
  delivery_rate: number | null;
  cancel_rate: number | null;
  return_rate: number | null;
  cancel_reasons: Record<string, number>;
  cod_collected: string;
  avg_submit_attempts: number | null;
  avg_minutes_to_confirm: number | null;
  avg_hours_to_deliver: number | null;
  api_calls: number;
  api_error_rate: number | null;
  api_avg_ms: number | null;
  api_p95_ms: number | null;
};

export async function listOrders(filters: OrderFilters) {
  return (await apiClient.get<Page<OrderListItem>>("/admin/orders", { params: filters })).data;
}
export async function getOrder(id: string) {
  return (await apiClient.get<AdminOrder>(`/admin/orders/${id}`)).data;
}
export async function retryVendorOrder(vendorOrderId: string) {
  return (await apiClient.post<AdminOrder>(`/admin/vendor-orders/${vendorOrderId}/retry`)).data;
}
export async function setVendorOrderState(vendorOrderId: string, body: Schema<"VendorStateIn">) {
  return (await apiClient.post<AdminOrder>(`/admin/vendor-orders/${vendorOrderId}/state`, body)).data;
}
export async function cancelVendorOrder(vendorOrderId: string, body: Schema<"VendorCancelIn">) {
  return (await apiClient.post<AdminOrder>(`/admin/vendor-orders/${vendorOrderId}/cancel`, body)).data;
}
export async function getVendorApiLogs(vendorOrderId: string) {
  return (await apiClient.get<VendorApiLog[]>(`/admin/vendor-orders/${vendorOrderId}/api-logs`)).data;
}
export async function getCustomerHistory(phone: string) {
  return (await apiClient.get<CustomerHistory>("/admin/customers/history", { params: { phone } })).data;
}
export async function getVendorPerformance(days: number, providerId?: string) {
  return (
    await apiClient.get<{ days: number; since: string; vendors: VendorPerformance[] }>("/admin/vendors/performance", {
      params: { days, provider_id: providerId },
    })
  ).data;
}

/** Checkout delivery cities (Orio list, with API fallback). Same source as the storefront. */
export async function getCheckoutCities() {
  return (await apiClient.get<Schema<"CitiesOut">>("/checkout/cities")).data;
}
