import type { Customer, PlanId, SubEvent } from "@/lib/metrics/types"

/** The subset of a Stripe subscription (with expanded customer) the adapter reads. */
export type StripeSub = {
  id: string
  status: "active" | "trialing" | "past_due" | "canceled" | "unpaid" | "incomplete" | "incomplete_expired" | "paused"
  created: number
  canceled_at: number | null
  ended_at: number | null
  customer: string | { id: string; name?: string | null; email?: string | null; address?: { country?: string | null } | null }
  items: { data: { quantity?: number | null; price: { unit_amount: number | null; recurring: { interval: "day" | "week" | "month" | "year"; interval_count: number } | null; nickname?: string | null; product?: string | { name?: string } } }[] }
}

const toMonth = (unix: number) => new Date(unix * 1000).toISOString().slice(0, 7)

/** Monthly recurring amount of one subscription in major units (e.g. dollars). */
export function subscriptionMrr(sub: StripeSub): number {
  let total = 0
  for (const item of sub.items.data) {
    const r = item.price.recurring
    if (!r || item.price.unit_amount == null) continue
    const perInterval = (item.price.unit_amount / 100) * (item.quantity ?? 1)
    const months = r.interval === "year" ? 12 * r.interval_count : r.interval === "month" ? r.interval_count : r.interval === "week" ? (7 * r.interval_count) / 30.4375 : r.interval_count / 30.4375
    total += perInterval / months
  }
  return Math.round(total * 100) / 100
}

/** Buckets MRR into the dashboard's plan tiers by amount (Stripe price names vary per account). */
export function tierFor(mrr: number): PlanId {
  return mrr >= 500 ? "scale" : mrr >= 100 ? "growth" : "starter"
}

/**
 * Converts Stripe subscriptions into customers with "new" and "churn" events.
 * Stripe's Events API only keeps 30 days, so mid-life expansion and contraction can't be
 * rebuilt from history; current MRR, plan mix, customers and churn dates are exact.
 */
export function subscriptionsToCustomers(subs: StripeSub[]): Customer[] {
  const byCustomer = new Map<string, Customer>()
  const paying = subs.filter((s) => s.status !== "incomplete" && s.status !== "incomplete_expired")
  for (const s of paying.sort((a, b) => a.created - b.created)) {
    const cus = typeof s.customer === "string" ? { id: s.customer } : s.customer
    const mrr = subscriptionMrr(s)
    if (mrr <= 0) continue
    const plan = tierFor(mrr)
    let c = byCustomer.get(cus.id)
    if (!c) {
      c = { id: cus.id, name: (typeof s.customer === "object" && (s.customer.name || s.customer.email)) || cus.id, domain: typeof s.customer === "object" ? (s.customer.email?.split("@")[1] ?? "") : "", country: (typeof s.customer === "object" && s.customer.address?.country) || "—", industry: "—", signupMonth: toMonth(s.created), plan, seats: 1, mrr: 0, status: "active", events: [] }
      byCustomer.set(cus.id, c)
    }
    const start = toMonth(s.created)
    const before = c.events.at(-1)?.after ?? 0
    c.events.push({ customerId: c.id, month: start, type: before > 0 ? "expansion" : c.events.length ? "reactivation" : "new", delta: mrr, after: before + mrr, plan, seats: 1, note: `Subscription ${s.id} started` } satisfies SubEvent)
    const end = s.ended_at ?? (s.status === "canceled" ? s.canceled_at : null)
    if (end) {
      const after = Math.max(0, (c.events.at(-1)?.after ?? 0) - mrr)
      c.events.push({ customerId: c.id, month: toMonth(end), type: after > 0 ? "contraction" : "churn", delta: -mrr, after, plan, seats: 1, note: `Subscription ${s.id} ended` })
    }
  }
  for (const c of byCustomer.values()) {
    c.events.sort((a, b) => a.month.localeCompare(b.month))
    let run = 0
    for (const e of c.events) e.after = Math.round((run += e.delta) * 100) / 100
    const last = c.events.at(-1)!
    c.mrr = last.after
    c.plan = last.plan
    c.status = last.after > 0 ? "active" : "churned"
  }
  return [...byCustomer.values()]
}
