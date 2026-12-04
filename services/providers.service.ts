import { apiClient } from "@/lib/api-client";
import type { Page, Schema } from "@/types";

export type Provider = Schema<"ProviderOut">;
export type ProviderUpdate = Schema<"ProviderUpdate">;
export type SyncJob = Schema<"SyncJobOut">;
export type SyncLog = Schema<"SyncLogOut">;

export async function listProviders() {
  return (await apiClient.get<Provider[]>("/admin/providers")).data;
}
export async function getProvider(id: string) {
  return (await apiClient.get<Provider>(`/admin/providers/${id}`)).data;
}
export async function updateProvider(id: string, body: ProviderUpdate) {
  return (await apiClient.patch<Provider>(`/admin/providers/${id}`, body)).data;
}
export async function startSync(id: string, syncType: "full" | "incremental" = "full") {
  return (await apiClient.post<SyncJob>(`/admin/providers/${id}/sync`, { sync_type: syncType })).data;
}
export async function listSyncJobs(params: { provider_id?: string; status?: string; limit: number; offset: number }) {
  return (await apiClient.get<Page<SyncJob>>("/admin/sync-jobs", { params })).data;
}
export async function getSyncJob(id: string) {
  return (await apiClient.get<SyncJob>(`/admin/sync-jobs/${id}`)).data;
}
export async function listSyncLogs(params: { job_id: string; limit: number; offset: number }) {
  return (await apiClient.get<Page<SyncLog>>("/admin/sync-logs", { params })).data;
}
