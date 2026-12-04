import type { Metadata } from "next";

import { MLView } from "@/features/admin/ranking/components/ml-view";

export const metadata: Metadata = { title: "Learned ranking" };

export default function Page() {
  return <MLView />;
}
