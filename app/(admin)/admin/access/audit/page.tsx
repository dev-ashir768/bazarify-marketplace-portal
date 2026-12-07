import { Suspense } from "react";
import type { Metadata } from "next";

import { AuditView } from "@/features/admin/access/components/audit-view";

export const metadata: Metadata = { title: "Audit log" };

export default function Page() {
  return (
    <Suspense>
      <AuditView />
    </Suspense>
  );
}
