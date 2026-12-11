import { Suspense } from "react";
import type { Metadata } from "next";

import { BannersView } from "@/features/admin/catalog/components/banners-view";

export const metadata: Metadata = { title: "Home banners" };

export default function Page() {
  return (
    <Suspense>
      <BannersView />
    </Suspense>
  );
}
