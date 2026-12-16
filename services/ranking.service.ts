import { apiClient } from "@/lib/api-client";
import type { Schema } from "@/types";

export type RankingRule = Schema<"RankingRuleOut">;
export type RankingRuleIn = Schema<"RankingRuleIn">;
export type RankingExplanation = Schema<"RankingExplanation">;

export const FACTORS = [
  "rating",
  "review_confidence",
  "popularity",
  "sales",
  "price_competitiveness",
  "availability",
  "image_quality",
  "engagement",
  "freshness",
] as const;

export const FACTOR_HELP: Record<string, string> = {
  rating: "Average star rating (confidence-adjusted)",
  review_confidence: "How many reviews back the rating",
  popularity: "30-day weighted views, clicks, carts, wishlists",
  sales: "30-day purchases",
  price_competitiveness: "Cheaper than others in its category",
  availability: "In stock, and more vendors selling it",
  image_quality: "Has a good, sharp main image",
  engagement: "Clicks, carts and wishlists per view",
  freshness: "Newly listed products get a boost",
};

export type MLModel = {
  id: string;
  version: string;
  status: string;
  error: string | null;
  rows: number;
  metrics: {
    train_products: number;
    validation_products: number;
    conversions: number;
    base_rate: number;
    validation_log_loss: number;
    baseline_log_loss: number;
    improvement: number;
  } | null;
  odds_ratio_per_std: Record<string, number> | null;
  started_at: string;
  finished_at: string | null;
};
export type MLStatus = {
  config: { model_id: string | null; alpha: number; auto_update: boolean };
  max_alpha: number;
  features: string[];
  models: MLModel[];
};
export type ForYouSettings = { enabled: boolean; default_limit: number };
export type ForYouPreview = {
  kind: string;
  /** Set when the preview was run for a customer by email. */
  customer?: { id: string; email: string; name: string | null } | null;
  items: Schema<"ProductListItem">[];
  signals: Record<
    string,
    {
      related_to?: string[];
      category_affinity?: string;
      category_name?: string | null;
      rank_score?: number;
      fallback?: string;
    }
  >;
};
export type RecommendationStatus = {
  runs: Record<string, { version: string; status: string; rows: number; started_at: string; finished_at: string | null } | null>;
  related_pairs: number;
  products_with_engagement: number;
  stats_updated_at: string | null;
  for_you: ForYouSettings;
};

export async function listRules() {
  return (await apiClient.get<RankingRule[]>("/admin/ranking-rules")).data;
}
export async function createRule(body: RankingRuleIn) {
  return (await apiClient.post<RankingRule>("/admin/ranking-rules", body)).data;
}
export async function updateRule(id: string, body: Schema<"RankingRuleUpdate">) {
  return (await apiClient.patch<RankingRule>(`/admin/ranking-rules/${id}`, body)).data;
}
export type RankedProduct = Schema<"RankedProduct">;
export type RankedPage = Schema<"RankedPage">;
export type RankingListParams = {
  q?: string;
  category_id?: string;
  sort?: string;
  limit: number;
  offset: number;
};

/** Every ranked product with its score, best first (or worst first). */
export async function listRankings(params: RankingListParams) {
  return (await apiClient.get<RankedPage>("/admin/rankings", { params })).data;
}

export async function explainRanking(productId: string) {
  return (await apiClient.get<RankingExplanation>(`/admin/products/${productId}/ranking`)).data;
}
export async function recomputeRankings() {
  return (await apiClient.post<{ task_id: string }>("/admin/ranking/recompute")).data;
}
export async function getMLStatus() {
  return (await apiClient.get<MLStatus>("/admin/ranking/ml")).data;
}
export async function trainML() {
  return (await apiClient.post<MLModel>("/admin/ranking/ml/train")).data;
}
export async function setMLConfig(body: Schema<"RankingMLConfigIn">) {
  return (await apiClient.put<MLStatus["config"]>("/admin/ranking/ml", body)).data;
}
export async function getRecommendationStatus() {
  return (await apiClient.get<RecommendationStatus>("/admin/recommendations")).data;
}
export async function recomputeRecommendations() {
  return (await apiClient.post<{ task_id: string }>("/admin/recommendations/recompute")).data;
}
export async function updateForYouSettings(body: Partial<ForYouSettings>) {
  return (await apiClient.put<ForYouSettings>("/admin/recommendations/for-you", body)).data;
}
export async function previewForYou(body: {
  user_id?: string | null;
  email?: string | null;
  owner?: string | null;
  limit?: number;
}) {
  return (await apiClient.post<ForYouPreview>("/admin/recommendations/for-you/preview", body)).data;
}
