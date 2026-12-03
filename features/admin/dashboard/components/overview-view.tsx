import { ConversionRates } from "@/features/admin/dashboard/components/conversion-rates";
import { GmvChart } from "@/features/admin/dashboard/components/gmv-chart";
import { LiveSessionCard } from "@/features/admin/dashboard/components/live-session-card";
import { MetricCards } from "@/features/admin/dashboard/components/metric-cards";
import { OverviewHero } from "@/features/admin/dashboard/components/overview-hero";
import { TopVendors } from "@/features/admin/dashboard/components/top-vendors";

export function OverviewView() {
  return (
    <div className="mx-auto flex w-full max-w-9xl flex-col gap-6">
      <OverviewHero />

      <div className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)]">
        <LiveSessionCard />
        <div className="flex min-w-0 flex-col gap-4">
          <MetricCards />
          <GmvChart />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <TopVendors />
        <ConversionRates />
      </div>
    </div>
  );
}
