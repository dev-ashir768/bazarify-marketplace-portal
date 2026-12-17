"use client";

import { ErrorView } from "@/components/shared/error-view";

/** Errors inside the admin shell: sidebar and header stay, only the page area shows the error. */
export default function AdminError(props: { error: Error & { digest?: string }; retry: () => void }) {
  return <ErrorView {...props} />;
}
