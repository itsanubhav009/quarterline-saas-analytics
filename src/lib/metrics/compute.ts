import type { Customer, Movements, PlanId, SubEvent } from "./types"
import { monthRange, monthsBetween, shiftMonth } from "./months"

/** All metric maths. Pure functions over subscription events; unit-tested in compute.test.ts. */

export function allEvents(customers: Customer[]): SubEvent[] {
  return customers.flatMap((c) => c.events)
}

/** MRR at the end of `month`: the running sum of every MRR change up to and including it. */
export function mrrAt(events: SubEvent[], month: string): number {
  let total = 0
  for (const e of events) if (e.month <= month) total += e.delta
  return round(total)
}

export function mrrSeries(events: SubEvent[], months: string[]): number[] {
  const byMonth = new Map<string, number>()
  for (const e of events) byMonth.set(e.month, (byMonth.get(e.month) ?? 0) + e.delta)
  let running = 0
  const first = months[0]
  for (const e of events) if (e.month < first) running += e.delta
  return months.map((m) => round((running += byMonth.get(m) ?? 0)))
}

export function movements(events: SubEvent[], month: string): Movements {
  const m: Movements = { new: 0, expansion: 0, contraction: 0, churned: 0, reactivation: 0, net: 0 }
  for (const e of events) {
    if (e.month !== month || e.type === "opening") continue
    if (e.type === "churn") m.churned += e.delta
    else m[e.type] += e.delta
    m.net += e.delta
  }
  return roundAll(m)
}

/** Customers with MRR > 0 at the end of `month`. */
export function activeAt(customers: Customer[], month: string): number {
  let n = 0
  for (const c of customers) if (customerMrrAt(c, month) > 0) n++
  return n
}

export function customerMrrAt(c: Customer, month: string): number {
  let after = 0
  for (const e of c.events) {
    if (e.month > month) break
    after = e.after
  }
  return after
}

export const arr = (mrr: number) => round(mrr * 12)
export const arpu = (mrr: number, active: number) => (active ? round(mrr / active) : 0)

/** Logo churn: customers lost during `month` ÷ customers active at the end of the previous month. */
export function logoChurnRate(customers: Customer[], month: string): number {
  const start = activeAt(customers, shiftMonth(month, -1))
  if (!start) return 0
  let lost = 0
  for (const c of customers) if (c.events.some((e) => e.month === month && e.type === "churn")) lost++
  return lost / start
}

/** Gross revenue churn: churned + contraction MRR in `month` ÷ MRR at the start of it. */
export function revenueChurnRate(events: SubEvent[], month: string): number {
  const start = mrrAt(events, shiftMonth(month, -1))
  if (!start) return 0
  const mv = movements(events, month)
  return -(mv.churned + mv.contraction) / start
}

/**
 * Net revenue retention over the trailing `window` months: MRR now from customers who were
 * paying at the start of the window, divided by what they paid then. New customers are excluded;
 * expansion, contraction, churn and reactivation of that base all count.
 */
export function nrr(customers: Customer[], month: string, window = 12): number {
  const startMonth = shiftMonth(month, -window)
  let base = 0
  let now = 0
  for (const c of customers) {
    const was = customerMrrAt(c, startMonth)
    if (was <= 0) continue
    base += was
    now += customerMrrAt(c, month)
  }
  return base ? now / base : 0
}

export function revenueByPlan(customers: Customer[], month: string): Record<PlanId, number> {
  const out: Record<PlanId, number> = { starter: 0, growth: 0, scale: 0 }
  for (const c of customers) {
    let after = 0
    let plan: PlanId = c.plan
    for (const e of c.events) {
      if (e.month > month) break
      after = e.after
      plan = e.plan
    }
    if (after > 0) out[plan] += after
  }
  return roundAll(out)
}

export type Cohort = { month: string; size: number; retention: (number | null)[] }

/**
 * Cohort retention by sign-up month. `logo` = share of the cohort still paying k months later;
 * `revenue` = cohort MRR k months later ÷ its MRR in the sign-up month (can exceed 100%).
 */
export function cohorts(customers: Customer[], months: string[], lastMonth: string, metric: "logo" | "revenue" = "logo"): Cohort[] {
  return months.map((cm) => {
    const members = customers.filter((c) => c.signupMonth === cm)
    const base = metric === "logo" ? members.length : members.reduce((s, c) => s + customerMrrAt(c, cm), 0)
    const span = monthsBetween(cm, lastMonth)
    const retention: (number | null)[] = []
    for (let k = 0; k < months.length; k++) {
      if (k > span || !base) {
        retention.push(null)
        continue
      }
      const at = shiftMonth(cm, k)
      const value = metric === "logo" ? members.filter((c) => customerMrrAt(c, at) > 0).length : members.reduce((s, c) => s + customerMrrAt(c, at), 0)
      retention.push(value / base)
    }
    return { month: cm, size: members.length, retention }
  })
}

export type Kpis = { mrr: number; arr: number; nrr: number; logoChurn: number; arpu: number; active: number }
export function kpisAt(customers: Customer[], events: SubEvent[], month: string): Kpis {
  const mrr = mrrAt(events, month)
  const active = activeAt(customers, month)
  return { mrr, arr: arr(mrr), nrr: nrr(customers, month), logoChurn: logoChurnRate(customers, month), arpu: arpu(mrr, active), active }
}

/** The same metric for the selected range and the range of equal length just before it. */
export function compareRanges(events: SubEvent[], start: string, end: string) {
  const months = monthRange(start, end)
  const len = months.length
  const prevMonths = monthRange(shiftMonth(start, -len), shiftMonth(start, -1))
  return { months, current: mrrSeries(events, months), previous: mrrSeries(events, prevMonths), prevMonths }
}

export const pctChange = (now: number, before: number) => (before ? (now - before) / Math.abs(before) : 0)

function round(n: number) {
  return Math.round(n * 100) / 100
}
function roundAll<T extends Record<string, number>>(o: T): T {
  for (const k in o) o[k] = round(o[k]) as T[typeof k]
  return o
}
