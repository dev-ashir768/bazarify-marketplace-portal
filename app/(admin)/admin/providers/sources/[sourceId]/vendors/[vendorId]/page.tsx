import { Suspense } from "react";

import { SourceVendorDetail } from "@/features/admin/sources/components/source-vendor-detail";

type Params = Promise<{ sourceId: string; vendorId: string }>;

async function Detail({ params }: { params: Params }) {
  const { sourceId, vendorId } = await params;
  return <SourceVendorDetail sourceId={sourceId} vendorId={vendorId} />;
}

export default function Page({ params }: { params: Params }) {
  return (
    <Suspense>
      <Detail params={params} />
    </Suspense>
  );
}
