import { Plus, Radio } from "lucide-react";

import { Button } from "@/components/ui/button";

export function OverviewHero() {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-ink md:text-[1.75rem]">
          Good Morning, Admin
        </h1>
        <p className="text-sm text-ink-muted">
          Here&apos;s what&apos;s happening across your marketplace today.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="lg" className="rounded-xl">
          <Plus data-icon="inline-start" />
          Invite Vendor
        </Button>
        <Button size="lg" className="rounded-xl bg-ink text-white hover:bg-ink/90">
          <Radio data-icon="inline-start" />
          Start Live
        </Button>
      </div>
    </div>
  );
}
