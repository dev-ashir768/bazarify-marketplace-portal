import { Suspense } from "react";
import type { Metadata } from "next";

import { UsersView } from "@/features/admin/access/components/users-view";

export const metadata: Metadata = { title: "Users" };

export default function Page() {
  return (
    <Suspense>
      <UsersView />
    </Suspense>
  );
}
