import { apiClient } from "@/lib/api-client";
import type { Schema } from "@/types";

export type AdminBanner = Schema<"AdminBannerOut">;
export type BannerPlacement = Schema<"BannerPlacement">;
export type BannerUpdate = Schema<"BannerUpdate">;
export type BannerSizeRule = Schema<"BannerSizeRule">;

/** Where each placement sits on the home page, and the artwork size that fills it best. */
export const PLACEMENTS: { value: BannerPlacement; label: string; hint: string }[] = [
  { value: "hero", label: "Main carousel", hint: "Large slider at the top. Wide artwork, e.g. 2400 × 836 px (at least 1600 × 550)." },
  { value: "side_top", label: "Side, top", hint: "Small slider on the right, top. E.g. 828 × 600 px (at least 600 × 430)." },
  { value: "side_bottom", label: "Side, bottom", hint: "Small slider on the right, bottom. E.g. 828 × 600 px (at least 600 × 430)." },
];

export async function getBannerSizeRules() {
  return (await apiClient.get<Record<BannerPlacement, BannerSizeRule>>("/admin/banners/size-rules")).data;
}

/** Same check the API makes, so admins see the problem before uploading. Null when it fits. */
export function sizeProblem(rule: BannerSizeRule | undefined, width: number, height: number): string | null {
  if (!rule) return null;
  const example = `e.g. ${Math.round(rule.min_width * 1.5)} × ${Math.round((rule.min_width * 1.5) / rule.ratio)} px`;
  if (width < rule.min_width || height < rule.min_height) {
    return `This image is ${width} × ${height} px. This slot needs at least ${rule.min_width} × ${rule.min_height} px (${example}).`;
  }
  const r = width / height;
  if (r < rule.min_ratio || r > rule.max_ratio) {
    return `This image is ${r < rule.min_ratio ? "too tall" : "too wide"} for this slot (${width} × ${height} px). Use a shape of about ${rule.ratio}:1 (${example}).`;
  }
  return null;
}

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

/** `placement` moves the banner to that slot together with the new image. */
export async function replaceBannerImage(id: string, file: File, placement?: BannerPlacement) {
  const form = new FormData();
  form.append("file", file);
  if (placement) form.append("placement", placement);
  return (await apiClient.put<AdminBanner>(`/admin/banners/${id}/image`, form)).data;
}

export async function deleteBanner(id: string) {
  await apiClient.delete(`/admin/banners/${id}`);
}
