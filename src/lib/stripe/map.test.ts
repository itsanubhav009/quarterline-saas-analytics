import { describe, expect, test } from "vitest"
import { subscriptionMrr, subscriptionsToCustomers, tierFor, type StripeSub } from "./map"
import { mrrAt } from "@/lib/metrics/compute"

const ts = (iso: string) => Math.floor(new Date(iso).getTime() / 1000)
const sub = (p: Partial<StripeSub> & { amount: number; interval?: "month" | "year"; quantity?: number }): StripeSub => ({
  id: p.id ?? "sub_1",
  status: p.status ?? "active",
  created: p.created ?? ts("2025-03-10"),
  canceled_at: p.canceled_at ?? null,
  ended_at: p.ended_at ?? null,
  customer: p.customer ?? { id: "cus_1", name: "Acme Example", email: "ops@acme.example.com", address: { country: "GB" } },
  items: { data: [{ quantity: p.quantity ?? 1, price: { unit_amount: p.amount, recurring: { interval: p.interval ?? "month", interval_count: 1 } } }] },
})

describe("Stripe adapter", () => {
  test("normalises intervals and quantities to monthly amounts", () => {
    expect(subscriptionMrr(sub({ amount: 4900 }))).toBe(49)
    expect(subscriptionMrr(sub({ amount: 120000, interval: "year" }))).toBe(100)
    expect(subscriptionMrr(sub({ amount: 2400, quantity: 5 }))).toBe(120)
  })
  test("tiers by amount", () => {
    expect(tierFor(49)).toBe("starter")
    expect(tierFor(240)).toBe("growth")
    expect(tierFor(900)).toBe("scale")
  })
  test("maps subscriptions to new and churn events per customer", () => {
    const customers = subscriptionsToCustomers([
      sub({ id: "sub_a", amount: 9900 }),
      sub({ id: "sub_b", amount: 2900, status: "canceled", created: ts("2025-01-05"), ended_at: ts("2025-06-20"), customer: { id: "cus_2", email: "x@beta.example.com" } }),
      sub({ id: "sub_c", amount: 5000, status: "incomplete", customer: { id: "cus_3" } }),
    ])
    expect(customers).toHaveLength(2)
    const acme = customers.find((c) => c.id === "cus_1")!
    expect(acme.name).toBe("Acme Example")
    expect(acme.country).toBe("GB")
    expect(acme.mrr).toBe(99)
    const beta = customers.find((c) => c.id === "cus_2")!
    expect(beta.status).toBe("churned")
    expect(beta.events.map((e) => [e.month, e.type])).toEqual([["2025-01", "new"], ["2025-06", "churn"]])
    const events = customers.flatMap((c) => c.events)
    expect(mrrAt(events, "2025-05")).toBe(128)
    expect(mrrAt(events, "2025-06")).toBe(99)
  })
})
