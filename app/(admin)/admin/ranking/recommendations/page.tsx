import type { Metadata } from "next";

import { RecommendationsView } from "@/features/admin/ranking/components/recommendations-view";

export const metadata: Metadata = { title: "Recommendations" };

export default function Page() {
  return <RecommendationsView />;
}
