import { describe, expect, test } from "vitest"
import type { Customer, SubEvent } from "./types"
import { activeAt, arpu, arr, cohorts, compareRanges, customerMrrAt, kpisAt, logoChurnRate, movements, mrrAt, mrrSeries, nrr, pctChange, revenueByPlan, revenueChurnRate } from "./compute"
import { monthRange, shiftMonth } from "./months"
import { generateDataset, FIRST_MONTH, LAST_MONTH, priceFor } from "./generate"

const ev = (customerId: string, month: string, type: SubEvent["type"], delta: number, after: number, plan: SubEvent["plan"] = "growth"): SubEvent => ({ customerId, month, type, delta, after, plan, seats: 1, note: "" })
const cust = (id: string, signupMonth: string, events: SubEvent[]): Customer => ({ id, name: id, domain: "", country: "US", industry: "", signupMonth, plan: events.at(-1)!.plan, seats: 1, mrr: events.at(-1)!.after, status: events.at(-1)!.after > 0 ? "active" : "churned", events })

// A: 100 → expands to 150 in Mar → churns in Jun.  B: 200, contracts to 120 in Apr.  C: new in Mar at 80.
const A = cust("A", "2025-01", [ev("A", "2025-01", "new", 100, 100), ev("A", "2025-03", "expansion", 50, 150), ev("A", "2025-06", "churn", -150, 0)])
const B = cust("B", "2025-01", [ev("B", "2025-01", "new", 200, 200, "scale"), ev("B", "2025-04", "contraction", -80, 120, "scale")])
const C = cust("C", "2025-03", [ev("C", "2025-03", "new", 80, 80, "starter")])
const fixture = [A, B, C]
const events = fixture.flatMap((c) => c.events)

describe("MRR", () => {
  test("is the running sum of changes", () => {
    expect(mrrAt(events, "2025-01")).toBe(300)
    expect(mrrAt(events, "2025-03")).toBe(430)
    expect(mrrAt(events, "2025-04")).toBe(350)
    expect(mrrAt(events, "2025-06")).toBe(200)
  })
  test("series matches point lookups, including history before the range", () => {
    const months = monthRange("2025-02", "2025-06")
    expect(mrrSeries(events, months)).toEqual(months.map((m) => mrrAt(events, m)))
  })
  test("ARR and ARPU", () => {
    expect(arr(350)).toBe(4200)
    expect(arpu(350, 3)).toBeCloseTo(116.67, 2)
    expect(arpu(100, 0)).toBe(0)
  })
})

describe("movements", () => {
  test("split by type and net equals the MRR change", () => {
    expect(movements(events, "2025-03")).toEqual({ new: 80, expansion: 50, contraction: 0, churned: 0, reactivation: 0, net: 130 })
    expect(movements(events, "2025-04").contraction).toBe(-80)
    expect(movements(events, "2025-06").churned).toBe(-150)
    for (const m of monthRange("2025-02", "2025-06")) expect(movements(events, m).net).toBeCloseTo(mrrAt(events, m) - mrrAt(events, shiftMonth(m, -1)))
  })
})

describe("customers and churn", () => {
  test("active count and per-customer MRR over time", () => {
    expect(activeAt(fixture, "2025-02")).toBe(2)
    expect(activeAt(fixture, "2025-05")).toBe(3)
    expect(activeAt(fixture, "2025-06")).toBe(2)
    expect(customerMrrAt(A, "2025-05")).toBe(150)
    expect(customerMrrAt(A, "2025-07")).toBe(0)
  })
  test("logo churn = lost ÷ active at the start of the month", () => {
    expect(logoChurnRate(fixture, "2025-06")).toBeCloseTo(1 / 3)
    expect(logoChurnRate(fixture, "2025-05")).toBe(0)
  })
  test("revenue churn counts churn and contraction against starting MRR", () => {
    expect(revenueChurnRate(events, "2025-04")).toBeCloseTo(80 / 430)
    expect(revenueChurnRate(events, "2025-06")).toBeCloseTo(150 / 350)
  })
})

describe("net revenue retention", () => {
  test("only the starting base counts; new customers are excluded", () => {
    // Base at 2025-01: A 100 + B 200 = 300. At 2025-04: A 150 + B 120 = 270 → 90%. C (new) ignored.
    expect(nrr(fixture, "2025-04", 3)).toBeCloseTo(0.9)
    // At 2025-03 vs 2025-02: A 150 + B 200 over 300 → 116.7%
    expect(nrr(fixture, "2025-03", 1)).toBeCloseTo(350 / 300)
  })
})

describe("revenue by plan and cohorts", () => {
  test("uses each customer's plan at that month", () => {
    expect(revenueByPlan(fixture, "2025-04")).toEqual({ starter: 80, growth: 150, scale: 120 })
  })
  test("logo and revenue retention by sign-up month", () => {
    const [jan] = cohorts(fixture, ["2025-01"], "2025-06", "logo")
    expect(jan.size).toBe(2)
    expect(jan.retention.slice(0, 1)).toEqual([1])
    const months = monthRange("2025-01", "2025-06")
    const logo = cohorts(fixture, months, "2025-06", "logo")[0]
    expect(logo.retention[5]).toBe(0.5) // A churned in June
    const rev = cohorts(fixture, months, "2025-06", "revenue")[0]
    expect(rev.retention[2]).toBeCloseTo(350 / 300) // expansion pushes revenue retention over 100%
    expect(cohorts(fixture, months, "2025-06")[2].retention[4]).toBeNull() // future months are empty
  })
})

describe("compare ranges and helpers", () => {
  test("previous range has the same length and ends the month before", () => {
    const r = compareRanges(events, "2025-04", "2025-06")
    expect(r.months).toEqual(["2025-04", "2025-05", "2025-06"])
    expect(r.prevMonths).toEqual(["2025-01", "2025-02", "2025-03"])
    expect(r.previous).toEqual([300, 300, 430])
  })
  test("percent change", () => {
    expect(pctChange(120, 100)).toBeCloseTo(0.2)
    expect(pctChange(5, 0)).toBe(0)
  })
})

describe("generated dataset", () => {
  const data = generateDataset()
  const all = data.flatMap((c) => c.events)
  test("is deterministic", () => {
    expect(generateDataset().map((c) => c.mrr)).toEqual(data.map((c) => c.mrr))
  })
  test("no customer ever has negative MRR and each event's after = running total", () => {
    for (const c of data) {
      let run = 0
      for (const e of c.events) {
        run += e.delta
        expect(Math.round(run * 100) / 100).toBeCloseTo(e.after)
        expect(e.after).toBeGreaterThanOrEqual(0)
      }
    }
  })
  test("prices follow the plan table", () => {
    for (const c of data) for (const e of c.events) if (e.after > 0) expect(e.after).toBe(priceFor(e.plan, e.seats))
  })
  test("grows over 24 months with realistic churn and NRR", () => {
    const k0 = kpisAt(data, all, FIRST_MONTH)
    const k1 = kpisAt(data, all, LAST_MONTH)
    expect(k1.mrr).toBeGreaterThan(k0.mrr * 2)
    expect(k1.logoChurn).toBeGreaterThan(0.005)
    expect(k1.logoChurn).toBeLessThan(0.06)
    expect(k1.nrr).toBeGreaterThan(0.9)
    expect(k1.nrr).toBeLessThan(1.25)
  })
  test("January sign-ups beat December on average (seasonality)", () => {
    const newIn = (m: string) => data.filter((c) => c.signupMonth === m).length
    expect(newIn("2026-01") + newIn("2025-01")).toBeGreaterThan(newIn("2025-12") + newIn("2024-12"))
  })
})
