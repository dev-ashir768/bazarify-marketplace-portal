import { apiClient } from "@/lib/api-client";
import type { Page, Schema } from "@/types";

export type AdminUser = Schema<"AdminUserOut">;
export type Role = Schema<"RoleOut">;
export type Permission = Schema<"PermissionOut">;
export type AuditLog = Schema<"AuditLogOut">;
export type Menu = Schema<"MenuNode">;

// Users
export async function listUsers(params: { q?: string; role?: string; limit: number; offset: number }) {
  return (await apiClient.get<Page<AdminUser>>("/admin/users", { params })).data;
}
export async function inviteStaff(body: Schema<"StaffInviteIn">) {
  return (await apiClient.post<AdminUser>("/admin/users", body)).data;
}
export async function updateUser(id: string, body: Schema<"UserUpdateIn">) {
  return (await apiClient.patch<AdminUser>(`/admin/users/${id}`, body)).data;
}
export async function resendInvite(id: string) {
  return (await apiClient.post<{ status: string }>(`/admin/users/${id}/invite`)).data;
}

// Roles
export async function listRoles() {
  return (await apiClient.get<Role[]>("/admin/roles")).data;
}
export async function listPermissions() {
  return (await apiClient.get<Permission[]>("/admin/permissions")).data;
}
export async function createRole(body: Schema<"RoleIn">) {
  return (await apiClient.post<Role>("/admin/roles", body)).data;
}
export async function updateRole(id: string, body: Schema<"RoleUpdateIn">) {
  return (await apiClient.patch<Role>(`/admin/roles/${id}`, body)).data;
}
export async function deleteRole(id: string) {
  await apiClient.delete(`/admin/roles/${id}`);
}

// Menus
export async function listMenus() {
  return (await apiClient.get<Menu[]>("/admin/menus")).data;
}
export async function createMenu(body: Schema<"MenuIn">) {
  return (await apiClient.post<Menu>("/admin/menus", body)).data;
}
export async function updateMenu(id: string, body: Schema<"MenuUpdate">) {
  return (await apiClient.patch<Menu>(`/admin/menus/${id}`, body)).data;
}
export async function reorderMenus(items: Schema<"MenuOrderItem">[]) {
  await apiClient.put("/admin/menus/order", items);
}
export async function deleteMenu(id: string) {
  await apiClient.delete(`/admin/menus/${id}`);
}

// Audit
export async function listAuditLogs(params: {
  actor_id?: string;
  resource_type?: string;
  resource_id?: string;
  since?: string;
  until?: string;
  limit: number;
  offset: number;
}) {
  return (await apiClient.get<Page<AuditLog>>("/admin/audit-logs", { params })).data;
}
