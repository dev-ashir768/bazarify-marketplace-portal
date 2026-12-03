"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@/components/ui/progress";
import { conversionRates } from "@/features/admin/dashboard/data";
import { cn } from "@/lib/utils";

export function ConversionRates() {
  return (
    <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Today&apos;s Conversion</CardTitle>
        <CardDescription>Funnel health across the marketplace</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {conversionRates.map((item) => (
          <Progress
            key={item.label}
            value={item.value}
            className={cn(
              "w-full gap-2 [&_[data-slot=progress-track]]:h-2.5 [&_[data-slot=progress-indicator]]:rounded-full",
              item.indicatorClass,
            )}
          >
            <div className="flex w-full items-center justify-between gap-3">
              <ProgressLabel className="text-sm font-medium text-ink">
                {item.label}
              </ProgressLabel>
              <ProgressValue className="font-price text-sm font-semibold text-ink" />
            </div>
          </Progress>
        ))}
      </CardContent>
    </Card>
  );
}
