"use client";

import { useSession } from "@/features/auth/hooks/use-session";

export function Welcome() {
  const { data: me } = useSession();
  const name = me?.full_name?.split(" ")[0] || me?.email;
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-semibold tracking-tight text-ink">{name ? `Welcome, ${name}` : "Welcome"}</h1>
      <p className="max-w-xl text-sm text-ink-muted">
        Live dashboard numbers (sales, orders, vendors) are wired in the next phase. Use the menu to reach
        the sections your role can access.
      </p>
    </div>
  );
}
