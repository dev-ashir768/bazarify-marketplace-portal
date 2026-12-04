import { Suspense } from "react";
import type { Metadata } from "next";

import { MatchesView } from "@/features/admin/catalog/components/matches-view";

export const metadata: Metadata = { title: "Match review" };

export default function Page() {
  return (
    <Suspense>
      <MatchesView />
    </Suspense>
  );
}
