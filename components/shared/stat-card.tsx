import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  href,
  alert,
  loading,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  href?: string;
  alert?: boolean;
  loading?: boolean;
}) {
  const body = (
    <Card className={cn("h-full rounded-2xl border-0 shadow-sm ring-1 ring-border/60", href && "transition-colors hover:ring-brand/40")}>
      <CardContent className="space-y-2">
        <p className="text-sm text-ink-muted">{label}</p>
        {loading ? (
          <Skeleton className="h-8 w-24" />
        ) : (
          <p className={cn("font-price text-2xl font-semibold tracking-tight", alert ? "text-sale" : "text-ink")}>{value}</p>
        )}
        {hint && <p className="text-xs text-ink-muted">{hint}</p>}
      </CardContent>
    </Card>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}
