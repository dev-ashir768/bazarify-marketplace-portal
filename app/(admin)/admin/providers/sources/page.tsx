import { Suspense } from "react";
import type { Metadata } from "next";

import { VendorDirectory } from "@/features/admin/sources/components/vendor-directory";

export const metadata: Metadata = { title: "Vendor directory" };

export default function Page() {
  return (
    <Suspense>
      <VendorDirectory />
    </Suspense>
  );
}
