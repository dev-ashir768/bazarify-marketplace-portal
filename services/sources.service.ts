import { apiClient } from "@/lib/api-client";
import type { Schema } from "@/types";

export type Source = Schema<"SourceOut">;
export type SourceVendor = Schema<"VendorListItem">;
export type SourceVendorDetail = Schema<"VendorDetail">;
export type VendorPage = Schema<"VendorPage">;
export type JobRef = Schema<"JobRef">;

const base = "/admin/sources";

export async function listSources() {
  return (await apiClient.get<Source[]>(base)).data;
}
export async function createSource(body: Schema<"SourceIn">) {
  return (await apiClient.post<Source>(base, body)).data;
}
export async function updateSource(id: string, body: Schema<"SourceUpdate">) {
  return (await apiClient.patch<Source>(`${base}/${id}`, body)).data;
}
export async function refreshSource(id: string) {
  return (await apiClient.post<{ task_id: string }>(`${base}/${id}/refresh`)).data;
}
export async function listSourceVendors(
  id: string,
  params: { q?: string; has_products?: boolean; imported?: boolean; limit: number; offset: number },
) {
  return (await apiClient.get<VendorPage>(`${base}/${id}/vendors`, { params })).data;
}
export async function getSourceVendor(id: string, vendorId: string, live = false) {
  return (await apiClient.get<SourceVendorDetail>(`${base}/${id}/vendors/${vendorId}`, { params: { live } })).data;
}
export async function importVendor(id: string, vendorId: string, body: Schema<"ImportIn">) {
  return (await apiClient.post<JobRef>(`${base}/${id}/vendors/${vendorId}/import`, body)).data;
}
export async function setVendorStores(id: string, vendorId: string, storeIds: number[]) {
  return (await apiClient.put<JobRef>(`${base}/${id}/vendors/${vendorId}/stores`, { store_ids: storeIds })).data;
}
export async function syncVendor(id: string, vendorId: string) {
  return (await apiClient.post<JobRef>(`${base}/${id}/vendors/${vendorId}/sync`)).data;
}
