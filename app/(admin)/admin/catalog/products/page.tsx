import { Suspense } from "react";
import type { Metadata } from "next";

import { ProductsList } from "@/features/admin/catalog/components/products-list";

export const metadata: Metadata = { title: "Products" };

export default function Page() {
  return (
    <Suspense>
      <ProductsList />
    </Suspense>
  );
}
