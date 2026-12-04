import { Suspense } from "react";

import { OrderDetail } from "@/features/admin/orders/components/order-detail";

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  return <OrderDetail id={(await params).id} />;
}

export default function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense>
      <Detail params={params} />
    </Suspense>
  );
}
