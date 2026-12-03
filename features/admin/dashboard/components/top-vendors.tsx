import { ArrowUpRight, Star } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { topVendors } from "@/features/admin/dashboard/data";

export function TopVendors() {
  return (
    <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Top Vendors</CardTitle>
        <CardDescription>Highest revenue sellers this week</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {topVendors.map((vendor) => (
          <div
            key={vendor.name}
            className="flex items-center gap-3 rounded-xl px-1 py-1.5 transition-colors hover:bg-surface"
          >
            <Avatar>
              <AvatarFallback className="bg-sidebar-accent text-xs font-semibold text-brand">
                {vendor.initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{vendor.name}</p>
              <p className="truncate text-xs text-ink-muted">{vendor.category}</p>
            </div>
            <div className="flex items-center gap-1 text-xs font-medium text-ink-muted">
              <Star className="size-3 fill-rating text-rating" />
              {vendor.rating}
            </div>
            <div className="flex min-w-20 items-center justify-end gap-1 font-price text-sm font-semibold text-success">
              {vendor.revenue}
              <ArrowUpRight className="size-3.5" />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
