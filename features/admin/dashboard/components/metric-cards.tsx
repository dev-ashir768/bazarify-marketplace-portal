import { TrendingDown, TrendingUp } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { overviewMetrics } from "@/features/admin/dashboard/data";
import { cn } from "@/lib/utils";

export function MetricCards() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {overviewMetrics.map((metric) => {
        const isUp = metric.tone === "up";

        return (
          <Card
            key={metric.label}
            className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60"
          >
            <CardContent className="space-y-3">
              <p className="text-sm text-ink-muted">{metric.label}</p>
              <div className="flex items-end justify-between gap-3">
                <p className="font-price text-2xl font-semibold tracking-tight text-ink">
                  {metric.value}
                </p>
                <Badge
                  variant="secondary"
                  className={cn(
                    "gap-1 rounded-full border-0 px-2 py-0.5 text-[11px] font-medium",
                    isUp
                      ? "bg-success-soft text-success"
                      : "bg-sale-soft text-sale",
                  )}
                >
                  {isUp ? (
                    <TrendingUp className="size-3" />
                  ) : (
                    <TrendingDown className="size-3" />
                  )}
                  {metric.change}
                </Badge>
              </div>
              <p className="text-xs text-ink-muted">vs yesterday</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
