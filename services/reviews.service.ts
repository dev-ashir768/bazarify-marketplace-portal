import { apiClient } from "@/lib/api-client";
import type { Page, Schema } from "@/types";

export type AdminReview = Schema<"AdminReviewOut">;
export type ReviewStatus = Schema<"ReviewStatus">;
export type ModerationLog = Schema<"ModerationLogOut">;
export type Report = Schema<"ReportOut">;

export async function listReviews(params: { status?: string; product_id?: string; reported?: boolean; limit: number; offset: number }) {
  return (await apiClient.get<Page<AdminReview>>("/admin/reviews", { params })).data;
}
export async function moderateReview(id: string, body: Schema<"ModerateIn">) {
  return (await apiClient.post<AdminReview>(`/admin/reviews/${id}/moderate`, body)).data;
}
export async function getModerationLogs(id: string) {
  return (await apiClient.get<ModerationLog[]>(`/admin/reviews/${id}/logs`)).data;
}
export async function listReports(params: { status?: string; limit: number; offset: number }) {
  return (await apiClient.get<Page<Report>>("/admin/review-reports", { params })).data;
}
export async function resolveReport(id: string, body: Schema<"ResolveReportIn">) {
  return (await apiClient.post<Report>(`/admin/review-reports/${id}/resolve`, body)).data;
}
