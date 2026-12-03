import axios from "axios";

import { apiClient } from "@/lib/api-client";
import { toApiError } from "@/lib/api-error";
import type { Schema } from "@/types";

export type PortalMe = Schema<"PortalMe">;
export type MenuNode = Schema<"MenuNode">;

/** Signs in through our own route handler (sets httpOnly cookies). Returns /admin/me. */
export async function login(input: { email: string; password: string; remember: boolean }): Promise<PortalMe> {
  try {
    return (await axios.post<PortalMe>("/api/auth/login", input)).data;
  } catch (error) {
    throw toApiError(error);
  }
}

export async function logout(): Promise<void> {
  await axios.post("/api/auth/logout").catch(() => undefined);
}

export async function getMe(): Promise<PortalMe> {
  return (await apiClient.get<PortalMe>("/admin/me")).data;
}

export async function forgotPassword(email: string): Promise<void> {
  await apiClient.post("/auth/forgot-password", { email });
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  await apiClient.post("/auth/reset-password", { token, new_password: newPassword });
}

export type UserProfile = Schema<"UserOut">;

export async function updateProfile(fullName: string): Promise<UserProfile> {
  return (await apiClient.patch<UserProfile>("/users/profile", { full_name: fullName })).data;
}

/** Other devices are signed out; this one gets new cookies (via /api/auth/password). */
export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  try {
    await axios.post("/api/auth/password", { current_password: currentPassword, new_password: newPassword });
  } catch (error) {
    throw toApiError(error);
  }
}
