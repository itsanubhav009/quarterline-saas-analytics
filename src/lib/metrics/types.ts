export type PlanId = "starter" | "growth" | "scale"
export type EventType = "opening" | "new" | "expansion" | "contraction" | "churn" | "reactivation"

/** One subscription change. `delta` is the change in MRR; `after` is the customer's MRR after it. */
export type SubEvent = {
  customerId: string
  month: string // YYYY-MM
  type: EventType
  delta: number
  after: number
  plan: PlanId
  seats: number
  note: string
}

export type Customer = {
  id: string
  name: string
  domain: string
  country: string
  industry: string
  signupMonth: string
  plan: PlanId
  seats: number
  mrr: number
  status: "active" | "churned"
  events: SubEvent[]
}

export type Movements = { new: number; expansion: number; contraction: number; churned: number; reactivation: number; net: number }
