"use client";

import { useQuery } from "@tanstack/react-query";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";

import { QueryError } from "@/components/shared/query-error";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCompact, formatDateTime, formatDay, formatPrice, humanize } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { getOfferHistory, type Offer } from "@/services/catalog.service";

const config = { price: { label: "Price", color: "var(--brand)" } } satisfies ChartConfig;

/** Price and stock history of one vendor offer. */
export function OfferHistorySheet({ offer, onOpenChange }: { offer: Offer | null; onOpenChange: (o: boolean) => void }) {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: queryKeys.catalog.offerHistory(offer?.id ?? ""),
    queryFn: () => getOfferHistory(offer!.id),
    enabled: !!offer,
  });
  const prices = (data?.prices ?? []).map((p) => ({ ...p, price: Number(p.price ?? 0), label: formatDay(p.recorded_at) }));
  return (
    <Sheet open={!!offer} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Offer history · {offer?.provider.name}</SheetTitle>
          <SheetDescription>Every price and stock change seen in syncs.</SheetDescription>
        </SheetHeader>
        <div className="space-y-4 px-4 pb-6">
          {error && <QueryError error={error} onRetry={() => refetch()} />}
          {isLoading && <Skeleton className="h-48 w-full" />}
          {prices.length > 1 && (
            <ChartContainer config={config} className="aspect-[16/8] w-full">
              <LineChart data={prices} margin={{ left: 4, right: 8, top: 8 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={24} />
                <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={(v: number) => formatCompact(v)} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line dataKey="price" type="stepAfter" stroke="var(--color-price)" strokeWidth={2} dot={false} />
              </LineChart>
            </ChartContainer>
          )}
          <div>
            <p className="mb-1 text-xs font-semibold tracking-wide text-ink-muted uppercase">Prices</p>
            {data?.prices.length === 0 && <p className="text-sm text-ink-muted">No changes recorded.</p>}
            {[...(data?.prices ?? [])].reverse().map((p, i) => (
              <div key={i} className="flex justify-between border-b border-border py-1.5 text-sm">
                <span>
                  {formatPrice(p.price)}
                  {p.compare_at_price && <span className="ml-2 text-xs text-ink-muted line-through">{formatPrice(p.compare_at_price)}</span>}
                </span>
                <span className="text-xs text-ink-muted">{formatDateTime(p.recorded_at)}</span>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold tracking-wide text-ink-muted uppercase">Stock</p>
            {[...(data?.inventory ?? [])].reverse().map((s, i) => (
              <div key={i} className="flex justify-between border-b border-border py-1.5 text-sm">
                <span>
                  {humanize(s.stock_status)}
                  {s.stock_quantity != null && ` · ${s.stock_quantity}`}
                </span>
                <span className="text-xs text-ink-muted">{formatDateTime(s.recorded_at)}</span>
              </div>
            ))}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
