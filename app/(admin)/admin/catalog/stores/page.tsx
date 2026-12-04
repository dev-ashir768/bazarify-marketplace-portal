import { Suspense } from "react";
import type { Metadata } from "next";

import { StoresView } from "@/features/admin/catalog/components/stores-view";

export const metadata: Metadata = { title: "Stores" };

export default function Page() {
  return (
    <Suspense>
      <StoresView />
    </Suspense>
  );
}
