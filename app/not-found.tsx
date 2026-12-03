import Link from "next/link";

import { Logo } from "@/components/layout/logo";
import { routes } from "@/config/routes";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-surface px-4">
      <Logo href={routes.auth.login} />
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-semibold text-ink">Page not found</h1>
        <p className="text-sm text-ink-muted">
          The page you are looking for does not exist.
        </p>
      </div>
      <Link
        href={routes.auth.login}
        className="inline-flex h-10 items-center rounded-xl bg-brand px-5 text-sm font-medium text-white transition-colors hover:bg-brand/90"
      >
        Back to sign in
      </Link>
    </div>
  );
}
