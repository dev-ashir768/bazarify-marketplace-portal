import { Suspense } from "react";

import { ProductDetail } from "@/features/admin/catalog/components/product-detail";

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  return <ProductDetail id={(await params).id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense>
      <Detail params={params} />
    </Suspense>
  );
}
