import { Radio, Users, ShoppingBag, Wallet } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { liveSession } from "@/features/admin/dashboard/data";

export function LiveSessionCard() {
  return (
    <Card className="overflow-hidden rounded-2xl border-0 bg-gradient-to-br from-[#f3e8ff] via-[#fce7f3] to-[#ede9fe] shadow-sm ring-0">
      <CardContent className="flex h-full flex-col gap-5 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Badge className="gap-1.5 rounded-full border-0 bg-sale px-2.5 text-white">
              <span className="size-1.5 animate-pulse rounded-full bg-white" />
              Live Now
            </Badge>
            <h3 className="text-lg font-semibold text-ink">{liveSession.title}</h3>
            <p className="text-sm text-ink-muted">by {liveSession.vendor}</p>
          </div>
          <div className="flex size-10 items-center justify-center rounded-full bg-white/70 text-brand shadow-sm">
            <Radio className="size-4" />
          </div>
        </div>

        <div className="relative flex flex-1 items-center justify-center overflow-hidden rounded-2xl bg-white/50 p-6">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(167,12,242,0.18),transparent_55%),radial-gradient(circle_at_80%_80%,rgba(83,32,147,0.16),transparent_50%)]" />
          <div className="relative flex size-28 items-center justify-center rounded-[1.5rem] bg-gradient-to-br from-brand to-brand-accent shadow-lg shadow-brand/25">
            <PackageGlyph />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <Stat icon={Users} label="Viewers" value={liveSession.viewers} />
          <Stat icon={ShoppingBag} label="Orders" value={liveSession.orders} />
          <Stat icon={Wallet} label="GMV" value={liveSession.gmv} />
        </div>

        <Button
          size="lg"
          className="w-full rounded-xl bg-ink text-white hover:bg-ink/90"
        >
          Open Live Room
        </Button>
      </CardContent>
    </Card>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-white/70 px-2.5 py-2 text-center shadow-sm">
      <div className="mb-1 flex items-center justify-center gap-1 text-ink-muted">
        <Icon className="size-3" />
        <span className="text-[10px] font-medium uppercase tracking-wide">
          {label}
        </span>
      </div>
      <p className="font-price text-sm font-semibold text-ink">{value}</p>
    </div>
  );
}

function PackageGlyph() {
  return (
    <svg
      viewBox="0 0 64 64"
      className="size-14 text-white"
      fill="none"
      aria-hidden
    >
      <path
        d="M12 22 32 10l20 12v24L32 54 12 46V22Z"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M12 22l20 12 20-12M32 34v20"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
