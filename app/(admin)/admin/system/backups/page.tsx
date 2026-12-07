import type { Metadata } from "next";

import { BackupsView } from "@/features/admin/system/components/backups-view";

export const metadata: Metadata = { title: "Backups" };

export default function Page() {
  return <BackupsView />;
}
