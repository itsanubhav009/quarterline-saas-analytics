"use client"

import { AreaChart } from "@/components/tremor/AreaChart"
import { moneyCompact } from "@/lib/format"

export function CustomerMrrChart({ data }: { data: { month: string; MRR: number }[] }) {
  return <AreaChart className="h-44" data={data} index="month" categories={["MRR"]} colors={["indigo"]} valueFormatter={(v) => moneyCompact(v)} yAxisWidth={52} showLegend={false} fill="gradient" />
}
