import { apiClient } from "@/lib/api-client";
import type { Schema } from "@/types";

export type AdminBanner = Schema<"AdminBannerOut">;
export type BannerPlacement = Schema<"BannerPlacement">;
export type BannerUpdate = Schema<"BannerUpdate">;

/** Where each placement sits on the home page, and the artwork size that fills it best. */
export const PLACEMENTS: { value: BannerPlacement; label: string; hint: string }[] = [
  { value: "hero", label: "Main carousel", hint: "Large slider at the top. Best size: 2400 × 820 px (wide)." },
  { value: "side_top", label: "Side, top", hint: "Small slider on the right, top. Best size: 828 × 600 px." },
  { value: "side_bottom", label: "Side, bottom", hint: "Small slider on the right, bottom. Best size: 828 × 600 px." },
];

export async function listBanners() {
  return (await apiClient.get<AdminBanner[]>("/admin/banners")).data;
}

/** `form` carries `file` plus the banner fields (multipart, as the API expects). */
export async function createBanner(form: FormData) {
  return (await apiClient.post<AdminBanner>("/admin/banners", form)).data;
}

export async function updateBanner(id: string, body: BannerUpdate) {
  return (await apiClient.patch<AdminBanner>(`/admin/banners/${id}`, body)).data;
}

export async function replaceBannerImage(id: string, file: File) {
  const form = new FormData();
  form.append("file", file);
  return (await apiClient.put<AdminBanner>(`/admin/banners/${id}/image`, form)).data;
}

export async function deleteBanner(id: string) {
  await apiClient.delete(`/admin/banners/${id}`);
}
