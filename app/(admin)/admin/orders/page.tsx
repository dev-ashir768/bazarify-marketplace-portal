import { Suspense } from "react";
import type { Metadata } from "next";

import { OrdersList } from "@/features/admin/orders/components/orders-list";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage() {
  return (
    <Suspense>
      <OrdersList />
    </Suspense>
  );
}
