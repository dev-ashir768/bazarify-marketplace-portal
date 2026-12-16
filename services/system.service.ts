import { apiClient } from "@/lib/api-client";
import type { Schema } from "@/types";

export type ImageSettings = Schema<"ImageSettings">;
export type Backup = { name: string; kind: string; created_at: string; size_bytes: number };
export type Health = {
  version: string;
  disk: { name: string; path: string; total_gb: number; used_gb: number; free_gb: number; used_pct: number; status: string }[];
  [probe: string]: unknown;
};
export type Retention = {
  policies: { setting: string; table: string; days: number; policy: string; minimum_days: number; rows: number; oldest: string | null }[];
  problems: string[];
};

export async function getImageSettings() {
  return (await apiClient.get<ImageSettings>("/admin/images/settings")).data;
}
export async function updateImageSettings(body: Schema<"ImageSettingsUpdate">) {
  return (await apiClient.put<ImageSettings>("/admin/images/settings", body)).data;
}
export async function getCacheStats() {
  return (await apiClient.get<Record<string, number>>("/admin/images/cache/stats")).data;
}
export async function cleanupCache(clearAll: boolean) {
  return (await apiClient.post<{ task_id: string }>("/admin/images/cache/cleanup", { clear_all: clearAll })).data;
}
export async function listBackups() {
  return (await apiClient.get<{ backups: Backup[]; pending_requests: number }>("/admin/backups")).data;
}
export async function requestBackup() {
  return (await apiClient.post<{ status: string; pending_requests: number }>("/admin/backups")).data;
}
export type BackupSettings = Schema<"BackupSettings">;
export async function getBackupSettings() {
  return (await apiClient.get<BackupSettings>("/admin/backups/settings")).data;
}
export async function updateBackupSettings(body: BackupSettings) {
  return (await apiClient.put<BackupSettings>("/admin/backups/settings", body)).data;
}
export async function deleteBackup(name: string) {
  return (await apiClient.delete<{ status: string }>(`/admin/backups/${name}`)).data;
}
export async function backupDownloadLink(name: string) {
  return (await apiClient.post<{ url: string; expires_at: string }>("/admin/backups/download-link", { name })).data;
}
export async function getHealth() {
  return (await apiClient.get<Health>("/admin/system/health")).data;
}
export async function getRetention() {
  return (await apiClient.get<Retention>("/admin/system/retention")).data;
}

export type SearchStatus = Schema<"SearchStatus"> & {
  read_only_blocked?: boolean;
  unused_index_count?: number;
};
export async function getSearchStatus() {
  return (await apiClient.get<SearchStatus>("/admin/search/status")).data;
}
export async function rebuildSearchIndex() {
  return (await apiClient.post<{ task_id: string }>("/admin/search/reindex")).data;
}
export async function clearSearchReadOnly() {
  return (await apiClient.post<{ cleared_indices: string[]; still_blocked: boolean }>("/admin/search/clear-read-only")).data;
}
export async function pruneSearchIndices() {
  return (await apiClient.post<{ deleted: string[]; kept: string | null }>("/admin/search/prune-indices")).data;
}
