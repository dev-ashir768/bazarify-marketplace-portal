import { Suspense } from "react";
import type { Metadata } from "next";

import { AnalyticsView } from "@/features/admin/analytics/components/analytics-view";

export const metadata: Metadata = { title: "Analytics" };

export default function Page() {
  return (
    <Suspense>
      <AnalyticsView />
    </Suspense>
  );
}
