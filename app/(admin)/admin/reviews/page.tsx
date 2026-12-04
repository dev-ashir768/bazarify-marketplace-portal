import { Suspense } from "react";
import type { Metadata } from "next";

import { ReviewsView } from "@/features/admin/reviews/components/reviews-view";

export const metadata: Metadata = { title: "Reviews" };

export default function Page() {
  return (
    <Suspense>
      <ReviewsView />
    </Suspense>
  );
}
