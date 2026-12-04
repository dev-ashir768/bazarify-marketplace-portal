import type { Metadata } from "next";

import { BrandsView } from "@/features/admin/catalog/components/brands-view";

export const metadata: Metadata = { title: "Brands" };

export default function Page() {
  return <BrandsView />;
}
