import type { Metadata } from "next";

import { ImageSettingsView } from "@/features/admin/system/components/image-settings-view";

export const metadata: Metadata = { title: "Image settings" };

export default function Page() {
  return <ImageSettingsView />;
}
