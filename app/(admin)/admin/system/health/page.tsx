import type { Metadata } from "next";

import { HealthView } from "@/features/admin/system/components/health-view";

export const metadata: Metadata = { title: "System health" };

export default function Page() {
  return <HealthView />;
}
