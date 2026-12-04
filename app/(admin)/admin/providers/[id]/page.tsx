import { Suspense } from "react";

import { ProviderDetail } from "@/features/admin/providers/components/provider-detail";

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  return <ProviderDetail id={(await params).id} />;
}

export default function ProviderPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense>
      <Detail params={params} />
    </Suspense>
  );
}
