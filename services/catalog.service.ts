import { apiClient } from "@/lib/api-client";
import type { Page, Schema } from "@/types";

export type AdminProduct = Schema<"AdminProductItem">;
export type AdminProductDetail = Schema<"AdminProductDetail">;
export type ProductUpdate = Schema<"ProductAdminUpdate">;
export type ProductStatus = Schema<"ProductStatus">;
export type Offer = Schema<"OfferOut">;
export type OfferMapping = Schema<"OfferMappingOut">;
export type OfferHistory = Schema<"OfferHistoryOut">;
export type Brand = Schema<"BrandOut">;
export type Category = Schema<"CategoryOut">;
export type MatchCandidate = Schema<"MatchCandidateDetail">;
export type MatchStatus = Schema<"MatchStatus">;
export type AdminStore = Schema<"AdminStoreOut">;
export type StoreStatus = Schema<"StoreStatus">;
export type AdminImage = Schema<"ImageAdminOut">;
export type QualityStatus = Schema<"QualityStatus">;
export type ImageSettings = Schema<"ImageSettings">;

// Products
export async function listProducts(params: {
  q?: string;
  status?: string;
  provider_id?: string;
  store_id?: string;
  category_id?: string;
  uncategorized?: boolean;
  limit: number;
  offset: number;
}) {
  return (await apiClient.get<Page<AdminProduct>>("/admin/products", { params })).data;
}
/** category_id null = back to automatic (the store's default category). */
export async function bulkSetCategory(productIds: string[], categoryId: string | null) {
  return (
    await apiClient.post<Schema<"BulkResult">>("/admin/products/bulk-category", {
      product_ids: productIds,
      category_id: categoryId,
    })
  ).data;
}
export async function getProduct(id: string) {
  return (await apiClient.get<AdminProductDetail>(`/admin/products/${id}`)).data;
}
export async function updateProduct(id: string, body: ProductUpdate) {
  return (await apiClient.patch<AdminProduct>(`/admin/products/${id}`, body)).data;
}
export async function listMappings(params: { product_id?: string; provider_id?: string; limit: number; offset: number }) {
  return (await apiClient.get<Page<OfferMapping>>("/admin/product-mappings", { params })).data;
}
export async function getOfferHistory(offerId: string) {
  return (await apiClient.get<OfferHistory>(`/admin/offers/${offerId}/history`)).data;
}

// Taxonomy (lists are public; changes are admin)
export async function listBrands() {
  return (await apiClient.get<Brand[]>("/brands")).data;
}
export async function listCategories() {
  return (await apiClient.get<Category[]>("/categories")).data;
}
export async function renameBrand(id: string, name: string) {
  return (await apiClient.patch<Brand>(`/admin/brands/${id}`, { name })).data;
}
export async function mergeBrand(id: string, intoBrandId: string) {
  return (await apiClient.post<Brand>(`/admin/brands/${id}/merge`, { into_brand_id: intoBrandId })).data;
}
export async function renameCategory(id: string, name: string) {
  return (await apiClient.patch<Category>(`/admin/categories/${id}`, { name })).data;
}
export async function createCategory(name: string, parentId: string | null) {
  return (await apiClient.post<Category>("/admin/categories", { name, parent_id: parentId })).data;
}
export async function deleteCategory(id: string) {
  await apiClient.delete(`/admin/categories/${id}`);
}

// Match review
export async function listMatches(params: { status?: string; limit: number; offset: number }) {
  return (await apiClient.get<Page<MatchCandidate>>("/admin/match-candidates", { params })).data;
}
export async function approveMatch(id: string) {
  return (await apiClient.post<MatchCandidate>(`/admin/match-candidates/${id}/approve`)).data;
}
export async function rejectMatch(id: string) {
  return (await apiClient.post<MatchCandidate>(`/admin/match-candidates/${id}/reject`)).data;
}

// Stores
export async function listStores(params: { q?: string; status?: string; provider_id?: string; limit: number; offset: number }) {
  return (await apiClient.get<Page<AdminStore>>("/admin/stores", { params })).data;
}
export async function updateStore(id: string, body: Schema<"StoreUpdate">) {
  return (await apiClient.patch<AdminStore>(`/admin/stores/${id}`, body)).data;
}

// Images
export async function listImages(params: {
  product_id?: string;
  quality_status?: string;
  processing_status?: string;
  include_inactive?: boolean;
  limit: number;
  offset: number;
}) {
  return (await apiClient.get<Page<AdminImage>>("/admin/images", { params })).data;
}
export async function updateImage(id: string, body: Schema<"ImageAdminUpdate">) {
  return (await apiClient.patch<AdminImage>(`/admin/images/${id}`, body)).data;
}
export async function reprocessImage(id: string) {
  return (await apiClient.post<{ task_id: string }>(`/admin/images/${id}/reprocess`)).data;
}
export async function reorderImages(productId: string, imageIds: string[]) {
  return (await apiClient.put<AdminImage[]>(`/admin/products/${productId}/images/order`, { image_ids: imageIds })).data;
}
