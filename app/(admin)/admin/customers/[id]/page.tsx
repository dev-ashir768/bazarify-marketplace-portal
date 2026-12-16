import { Suspense } from "react";

import { CustomerDetail } from "@/features/admin/customers/components/customer-detail";

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  return <CustomerDetail id={(await params).id} />;
}

export default function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense>
      <Detail params={params} />
    </Suspense>
  );
}
