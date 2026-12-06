import type { Customer, PlanId } from "./types"
import { monthRange, shiftMonth } from "./months"

/**
 * Deterministic 24-month sample dataset for a B2B SaaS: seasonal sign-ups, plan-dependent
 * churn (higher in a customer's first months), seat expansion, upgrades, downgrades and
 * win-backs. Seeded, so every visitor and every test sees the same numbers.
 */
export const FIRST_MONTH = "2024-12"
export const LAST_MONTH = "2026-11"
export const OPENING_MONTH = shiftMonth(FIRST_MONTH, -1)

export const plans: Record<PlanId, { name: string; seat: number; minSeats: number; maxSeats: number }> = {
  starter: { name: "Starter", seat: 29, minSeats: 1, maxSeats: 3 },
  growth: { name: "Growth", seat: 24, minSeats: 4, maxSeats: 15 },
  scale: { name: "Scale", seat: 19, minSeats: 16, maxSeats: 80 },
}
const planFee: Record<PlanId, number> = { starter: 0, growth: 49, scale: 199 }
export const priceFor = (plan: PlanId, seats: number) => planFee[plan] + plans[plan].seat * seats

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const first = ["North", "Blue", "Copper", "Silver", "Bright", "Clear", "Still", "Field", "Harbor", "Cedar", "Pine", "Lumen", "Arc", "Tidal", "Granite", "Juniper", "Orbit", "Signal", "Kite", "Marble", "Fable", "Ember", "Quill", "Atlas", "Moss", "Prism", "Ridge", "Wren", "Delta", "Echo"]
const second = ["loop", "stack", "works", "labs", "metrics", "desk", "flow", "base", "path", "point", "craft", "grid", "line", "forge", "nest", "port", "mint", "pulse", "lane", "yard"]
const suffix = ["", " Inc", " Ltd", " Co", " HQ", " Studio", " Health", " Logistics", " Legal", " Learning"]
const countries = [["US", 46], ["GB", 16], ["DE", 8], ["CA", 7], ["AU", 6], ["NL", 4], ["FR", 4], ["IN", 4], ["SG", 3], ["SE", 2]] as const
const industries = ["Software", "Agency", "E-commerce", "Healthcare", "Education", "Finance", "Logistics", "Media", "Legal", "Real estate"]
const season = [1.28, 1.1, 1.05, 1.0, 0.95, 0.9, 0.84, 0.86, 1.16, 1.1, 1.02, 0.74] // Jan..Dec

export function generateDataset(seed = 20261130): Customer[] {
  const rnd = mulberry32(seed)
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rnd() * xs.length)]
  const weighted = () => {
    const total = countries.reduce((s, [, w]) => s + w, 0)
    let r = rnd() * total
    for (const [c, w] of countries) if ((r -= w) <= 0) return c
    return "US"
  }
  const usedNames = new Set<string>()
  const name = () => {
    for (;;) {
      const n = `${pick(first)}${pick(second)}${pick(suffix)}`
      if (!usedNames.has(n)) {
        usedNames.add(n)
        return n
      }
    }
  }
  const startPlan = (): PlanId => (rnd() < 0.58 ? "starter" : rnd() < 0.82 ? "growth" : "scale")
  const seatsFor = (p: PlanId) => plans[p].minSeats + Math.floor(rnd() ** 2 * (plans[p].maxSeats - plans[p].minSeats + 1))

  const customers: Customer[] = []
  let idn = 1001
  const make = (signupMonth: string, opening: boolean) => {
    const plan = startPlan()
    const seats = seatsFor(plan)
    const mrr = priceFor(plan, seats)
    const n = name()
    const c: Customer = {
      id: `cus_${(idn++).toString(36)}`,
      name: n,
      domain: `${n.split(" ")[0].toLowerCase()}.example.com`,
      country: weighted(),
      industry: pick(industries),
      signupMonth,
      plan,
      seats,
      mrr,
      status: "active",
      events: [{ customerId: "", month: opening ? OPENING_MONTH : signupMonth, type: opening ? "opening" : "new", delta: mrr, after: mrr, plan, seats, note: opening ? `On ${plans[plan].name} before the reporting period` : `Subscribed to ${plans[plan].name} with ${seats} seat${seats > 1 ? "s" : ""}` }],
    }
    c.events[0].customerId = c.id
    customers.push(c)
    return c
  }

  // Customers already paying before the 24-month window, with sign-ups spread over the prior 18 months.
  for (let i = 0; i < 260; i++) make(shiftMonth(OPENING_MONTH, -Math.floor(rnd() * 18)), true)

  const months = monthRange(FIRST_MONTH, LAST_MONTH)
  months.forEach((m, idx) => {
    // Existing customers first: churn, expansion, contraction, win-back.
    for (const c of customers) {
      const last = c.events[c.events.length - 1]
      const tenure = monthsSince(c.signupMonth, m)
      if (c.status === "churned") {
        if (rnd() < 0.012 && monthsSince(last.month, m) >= 2) {
          const plan: PlanId = last.plan === "scale" ? "growth" : last.plan
          const seats = Math.max(plans[plan].minSeats, Math.min(plans[plan].maxSeats, last.seats || plans[plan].minSeats))
          const mrr = priceFor(plan, seats)
          c.events.push({ customerId: c.id, month: m, type: "reactivation", delta: mrr, after: mrr, plan, seats, note: `Came back on ${plans[plan].name}` })
          c.status = "active"
        }
        continue
      }
      if (last.month === m) continue
      const baseChurn = { starter: 0.034, growth: 0.017, scale: 0.008 }[last.plan] * (tenure < 3 ? 1.7 : tenure > 12 ? 0.75 : 1)
      const r = rnd()
      if (r < baseChurn) {
        c.events.push({ customerId: c.id, month: m, type: "churn", delta: -last.after, after: 0, plan: last.plan, seats: last.seats, note: pick(["Cancelled: switched to a competitor", "Cancelled: budget cuts", "Cancelled: no longer needed", "Cancelled: company closed", "Payment failed and not recovered"]) })
        c.status = "churned"
      } else if (r < baseChurn + 0.058) {
        // Expansion: add seats, or upgrade the plan when seats outgrow it.
        let { plan, seats } = last
        seats += 1 + Math.floor(rnd() * (plan === "scale" ? 8 : 3))
        let note = `Added ${seats - last.seats} seat${seats - last.seats > 1 ? "s" : ""}`
        if (seats > plans[plan].maxSeats && plan !== "scale") {
          plan = plan === "starter" ? "growth" : "scale"
          seats = Math.max(seats, plans[plan].minSeats)
          note = `Upgraded to ${plans[plan].name} (${seats} seats)`
        }
        seats = Math.min(seats, plans.scale.maxSeats)
        const mrr = priceFor(plan, seats)
        if (mrr > last.after) c.events.push({ customerId: c.id, month: m, type: "expansion", delta: mrr - last.after, after: mrr, plan, seats, note })
      } else if (r < baseChurn + 0.058 + 0.013 && last.seats > plans[last.plan].minSeats) {
        const seats = Math.max(plans[last.plan].minSeats, last.seats - 1 - Math.floor(rnd() * 2))
        const mrr = priceFor(last.plan, seats)
        if (mrr < last.after) c.events.push({ customerId: c.id, month: m, type: "contraction", delta: mrr - last.after, after: mrr, plan: last.plan, seats, note: `Removed ${last.seats - seats} seat${last.seats - seats > 1 ? "s" : ""}` })
      }
    }
    // Then this month's sign-ups: steady growth with seasonality and noise.
    const monthIdx = Number(m.slice(5)) - 1
    const count = Math.round(16 * 1.035 ** idx * season[monthIdx] * (0.85 + rnd() * 0.3))
    for (let i = 0; i < count; i++) make(m, false)
  })

  for (const c of customers) {
    const last = c.events[c.events.length - 1]
    c.plan = last.plan
    c.seats = last.seats
    c.mrr = last.after
    c.status = last.after > 0 ? "active" : "churned"
  }
  return customers
}

function monthsSince(from: string, to: string) {
  const [ay, am] = from.split("-").map(Number)
  const [by, bm] = to.split("-").map(Number)
  return (by - ay) * 12 + (bm - am)
}
