import { connection } from "next/server"
import { fetchSubscriptions, stripeEnabled } from "@/lib/stripe/client"
import { subscriptionsToCustomers } from "@/lib/stripe/map"

/** Tests the read-only Stripe key and returns a summary. Never returns the key or raw data. */
export async function GET() {
  await connection() // always check the key at request time
  if (!stripeEnabled()) return Response.json({ connected: false, reason: "STRIPE_RESTRICTED_KEY is not set on the server." })
  try {
    const subs = await fetchSubscriptions(500)
    const customers = subscriptionsToCustomers(subs)
    const mrr = customers.reduce((s, c) => s + c.mrr, 0)
    return Response.json({ connected: true, subscriptions: subs.length, customers: customers.length, activeCustomers: customers.filter((c) => c.status === "active").length, mrr: Math.round(mrr) })
  } catch (err) {
    return Response.json({ connected: false, reason: err instanceof Error ? err.message : "Stripe request failed" }, { status: 502 })
  }
}
