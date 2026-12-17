import { apiClient } from "@/lib/api-client";
import type { Schema } from "@/types";

export type Promotion = Schema<"PromotionOut">;
export type PromotionFields = Schema<"PromotionFields">;
export type PromotionStrength = Schema<"PromotionStrength">;
export type PromotionUpdate = Schema<"PromotionUpdate">;

export const STRENGTHS: { value: PromotionStrength; label: string; hint: string }[] = [
  { value: "light", label: "Light", hint: "A small nudge: matching products move up a little among similar results." },
  { value: "medium", label: "Medium", hint: "Clearly ahead of similar results, but a much better match still wins." },
  { value: "strong", label: "Strong", hint: "Almost always first among results that match what the customer typed." },
];

export async function listPromotions() {
  return (await apiClient.get<Promotion[]>("/admin/promotions")).data;
}
export async function createPromotion(body: PromotionFields) {
  return (await apiClient.post<Promotion>("/admin/promotions", body)).data;
}
export async function updatePromotion(id: string, body: PromotionUpdate) {
  return (await apiClient.patch<Promotion>(`/admin/promotions/${id}`, body)).data;
}
export async function deletePromotion(id: string) {
  await apiClient.delete(`/admin/promotions/${id}`);
}

export type PromotionPreview = Schema<"PromotionPreview">;
export async function previewPromotion(body: PromotionFields) {
  return (await apiClient.post<PromotionPreview>("/admin/promotions/preview", body)).data;
}

export type StoreOrder = Schema<"StoreOrderOut">;
export async function getStoreOrder() {
  return (await apiClient.get<StoreOrder>("/admin/store-order")).data;
}
export type StoreOrderEntry = { slug: string; products: string[] };
export async function saveStoreOrder(stores: StoreOrderEntry[]) {
  return (await apiClient.put<StoreOrder>("/admin/store-order", { stores })).data;
}
