import { Suspense } from "react";
import type { Metadata } from "next";

import { ImagesView } from "@/features/admin/catalog/components/images-view";

export const metadata: Metadata = { title: "Images" };

export default function Page() {
  return (
    <Suspense>
      <ImagesView />
    </Suspense>
  );
}
