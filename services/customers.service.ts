import { apiClient } from "@/lib/api-client";
import type { Page, Schema } from "@/types";

export type CustomerListItem = Schema<"CustomerListItem">;
export type CustomerDetail = Schema<"CustomerDetail">;

export type CustomerFilters = {
  q?: string;
  state?: string;
  signup?: string;
  sort?: string;
  limit: number;
  offset: number;
};

export async function listCustomers(params: CustomerFilters) {
  return (await apiClient.get<Page<CustomerListItem>>("/admin/customers", { params })).data;
}
export async function getCustomer(id: string) {
  return (await apiClient.get<CustomerDetail>(`/admin/customers/${id}`)).data;
}
export async function setCustomerActive(id: string, is_active: boolean) {
  return (await apiClient.patch<CustomerListItem>(`/admin/customers/${id}`, { is_active })).data;
}
export async function signCustomerOut(id: string) {
  await apiClient.post(`/admin/customers/${id}/sign-out`);
}
