import { Suspense } from "react";
import type { Metadata } from "next";

import { SyncJobsPage } from "@/features/admin/providers/components/sync-jobs-page";

export const metadata: Metadata = { title: "Sync jobs" };

export default function Page() {
  return (
    <Suspense>
      <SyncJobsPage />
    </Suspense>
  );
}
