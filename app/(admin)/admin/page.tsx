import { Suspense } from "react";

import { DashboardView } from "@/features/admin/dashboard/components/dashboard-view";

export default function AdminHomePage() {
  return (
    <Suspense>
      <DashboardView />
    </Suspense>
  );
}
