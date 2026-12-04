import { Suspense } from "react";
import type { Metadata } from "next";

import { ProvidersList } from "@/features/admin/providers/components/providers-list";

export const metadata: Metadata = { title: "Vendors" };

export default function ProvidersPage() {
  return (
    <Suspense>
      <ProvidersList />
    </Suspense>
  );
}
