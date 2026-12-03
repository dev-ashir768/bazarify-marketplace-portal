"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { gmvPerformance } from "@/features/admin/dashboard/data";

const chartConfig = {
  gmv: {
    label: "GMV (₨M)",
    color: "var(--brand)",
  },
} satisfies ChartConfig;

export function GmvChart() {
  return (
    <Card className="rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">GMV Performance</CardTitle>
        <CardDescription>Weekly marketplace gross merchandise value</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="aspect-[16/7] w-full">
          <AreaChart data={gmvPerformance} margin={{ left: 0, right: 8, top: 8 }}>
            <defs>
              <linearGradient id="gmvFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-gmv)" stopOpacity={0.35} />
                <stop offset="100%" stopColor="var(--color-gmv)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="day"
              tickLine={false}
              axisLine={false}
              tickMargin={10}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              width={28}
              tickFormatter={(value) => `${value}`}
            />
            <ChartTooltip
              cursor={{ stroke: "var(--brand)", strokeOpacity: 0.25 }}
              content={<ChartTooltipContent indicator="line" />}
            />
            <Area
              dataKey="gmv"
              type="monotone"
              fill="url(#gmvFill)"
              stroke="var(--color-gmv)"
              strokeWidth={2.5}
              dot={{
                r: 4,
                fill: "var(--brand-accent)",
                stroke: "#fff",
                strokeWidth: 2,
              }}
              activeDot={{ r: 5 }}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
