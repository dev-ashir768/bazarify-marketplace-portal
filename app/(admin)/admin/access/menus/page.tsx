import type { Metadata } from "next";

import { MenusView } from "@/features/admin/access/components/menus-view";

export const metadata: Metadata = { title: "Menus" };

export default function Page() {
  return <MenusView />;
}
