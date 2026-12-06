import "server-only"
import type { StripeSub } from "./map"

/**
 * Read-only Stripe adapter. Uses a restricted key (STRIPE_RESTRICTED_KEY) with read access to
 * Subscriptions and Customers only; it never writes. Plain fetch, no SDK needed for two GETs.
 */
export const stripeKey = () => process.env.STRIPE_RESTRICTED_KEY
export const stripeEnabled = () => Boolean(stripeKey())

export async function fetchSubscriptions(max = 2000): Promise<StripeSub[]> {
  const key = stripeKey()
  if (!key) throw new Error("STRIPE_RESTRICTED_KEY is not set")
  const out: StripeSub[] = []
  let after: string | undefined
  while (out.length < max) {
    const qs = new URLSearchParams({ status: "all", limit: "100", "expand[]": "data.customer" })
    if (after) qs.set("starting_after", after)
    const res = await fetch(`https://api.stripe.com/v1/subscriptions?${qs}`, { headers: { authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(15_000) })
    if (res.status === 401 || res.status === 403) throw new Error("Stripe rejected the key. Check it's a restricted key with read access to Subscriptions and Customers.")
    if (!res.ok) throw new Error(`Stripe returned ${res.status}`)
    const page = (await res.json()) as { data: StripeSub[]; has_more: boolean }
    out.push(...page.data)
    if (!page.has_more || !page.data.length) break
    after = page.data.at(-1)!.id
  }
  return out
}
