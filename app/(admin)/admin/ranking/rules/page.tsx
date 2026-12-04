import type { Metadata } from "next";

import { RulesView } from "@/features/admin/ranking/components/rules-view";

export const metadata: Metadata = { title: "Ranking rules" };

export default function Page() {
  return <RulesView />;
}
