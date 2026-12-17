"use client";

import { ErrorView } from "@/components/shared/error-view";

import "./globals.css";

/** Last resort when the root layout itself fails; must render its own html and body. */
export default function GlobalError(props: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="en">
      <body className="bg-white font-sans antialiased">
        <ErrorView {...props} />
      </body>
    </html>
  );
}
