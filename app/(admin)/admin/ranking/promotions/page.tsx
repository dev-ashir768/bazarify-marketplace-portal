import type { Metadata } from "next";

import { PromotionsView } from "@/features/admin/ranking/components/promotions-view";

export const metadata: Metadata = { title: "Promotions" };

export default function Page() {
  return <PromotionsView />;
}
