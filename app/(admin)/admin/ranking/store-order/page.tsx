import type { Metadata } from "next";

import { StoreOrderView } from "@/features/admin/ranking/components/store-order-view";

export const metadata: Metadata = { title: "Store order" };

export default function Page() {
  return <StoreOrderView />;
}
