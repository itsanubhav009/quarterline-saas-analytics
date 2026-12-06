"use client"

import { useMemo } from "react"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Heatmap } from "./heatmap"
import { customers, FIRST_MONTH, LAST_MONTH } from "@/lib/data"
import { cohorts } from "@/lib/metrics/compute"
import { monthRange } from "@/lib/metrics/months"
import { useUrlParam } from "@/lib/use-url-param"
import { pct } from "@/lib/format"

export function CohortView() {
  const [metric, setMetric] = useUrlParam<"logo" | "revenue">("metric", "logo", ["logo", "revenue"])
  const months = monthRange(FIRST_MONTH, LAST_MONTH)
  const rows = useMemo(() => cohorts(customers, months, LAST_MONTH, metric).reverse(), [metric]) // eslint-disable-line react-hooks/exhaustive-deps
  const avgAt = (k: number) => {
    const vals = rows.map((r) => r.retention[k]).filter((v): v is number => v != null)
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-[-0.01em]">Cohort retention</h1>
          <p className="text-xs text-muted-foreground">Customers grouped by the month they first paid. {metric === "logo" ? "Share still paying." : "Their MRR against what they paid at sign-up; expansion can push it past 100%."}</p>
        </div>
        <ToggleGroup value={[metric]} onValueChange={(v) => v[0] && setMetric(v[0] as "logo" | "revenue")} variant="outline" size="sm" aria-label="Retention metric">
          <ToggleGroupItem value="logo" data-testid="metric-logo">Logo retention</ToggleGroupItem>
          <ToggleGroupItem value="revenue" data-testid="metric-revenue">Revenue retention</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {[3, 6, 12].map((k) => (
          <div key={k} className="border border-border bg-card p-3.5" data-testid={`avg-m${k}`}>
            <p className="text-xs text-muted-foreground">Average at month {k}</p>
            <p className="tabular mt-1 text-lg font-semibold">{avgAt(k) != null ? pct(avgAt(k)!) : "—"}</p>
          </div>
        ))}
      </div>
      <section className="min-w-0 border border-border bg-card p-4" aria-label="Retention heatmap">
        <Heatmap rows={rows} columns={months.length} metric={metric} />
      </section>
    </div>
  )
}
