import { customers, events, LAST_MONTH } from "./data"
import { activeAt, arpu, cohorts, kpisAt, logoChurnRate, movements, mrrAt, mrrSeries, nrr, revenueByPlan, type Cohort, type Kpis } from "./metrics/compute"
import { plans } from "./metrics/generate"
import { monthRange, shiftMonth } from "./metrics/months"
import type { Movements, PlanId } from "./metrics/types"
import { RANGES, resolveRange, type RangeKey } from "./ranges"

export type OverviewData = {
  k: Kpis
  kPrev: Kpis
  months: string[]
  series: number[]
  prevSeries: number[]
  nrrS: number[]
  churnS: number[]
  arpuS: number[]
  total: Movements
  monthly: (Movements & { month: string; mrr: number })[]
  byPlan: { plan: PlanId; name: string; value: number; customers: number }[]
  cohortRows: Cohort[]
  startMrr: number
}
export type RecentEvent = { customerId: string; name: string; note: string; delta: number }

/** Everything the overview shows, for one range. Runs on the server so the browser only renders. */
export function computeOverview(range: RangeKey): OverviewData {
  const r = resolveRange(range)
  const series = mrrSeries(events, r.months)
  const total: Movements = { new: 0, expansion: 0, contraction: 0, churned: 0, reactivation: 0, net: 0 }
  const monthly = r.months.map((m) => {
    const mv = movements(events, m)
    for (const key of Object.keys(total) as (keyof Movements)[]) total[key] = Math.round((total[key] + mv[key]) * 100) / 100
    return { month: m, ...mv, mrr: mrrAt(events, m) }
  })
  const byPlanMrr = revenueByPlan(customers, r.end)
  return {
    k: kpisAt(customers, events, r.end),
    kPrev: kpisAt(customers, events, r.prevEnd),
    months: r.months,
    series,
    prevSeries: r.comparable ? mrrSeries(events, monthRange(r.prevStart, r.prevEnd)) : [],
    nrrS: r.months.map((m) => nrr(customers, m)),
    churnS: r.months.map((m) => logoChurnRate(customers, m)),
    arpuS: r.months.map((m, i) => arpu(series[i], activeAt(customers, m))),
    total,
    monthly,
    byPlan: (Object.keys(plans) as PlanId[]).map((p) => ({ plan: p, name: plans[p].name, value: byPlanMrr[p], customers: customers.filter((c) => c.status === "active" && c.plan === p).length })),
    cohortRows: cohorts(customers, monthRange(shiftMonth(r.end, -11), r.end), r.end, "logo"),
    startMrr: mrrAt(events, r.prevEnd),
  }
}

export function allOverviews() {
  return Object.fromEntries(RANGES.map((k) => [k, computeOverview(k)])) as Record<RangeKey, OverviewData>
}

export function recentEvents(): RecentEvent[] {
  return events
    .filter((e) => e.month === LAST_MONTH && e.type !== "opening")
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 7)
    .map((e) => ({ customerId: e.customerId, name: customers.find((c) => c.id === e.customerId)!.name, note: e.note, delta: e.delta }))
}
