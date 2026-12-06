import type { Metadata } from "next"
import { StripeStatus } from "@/components/stripe-status"
import { stripeEnabled } from "@/lib/stripe/client"

export const metadata: Metadata = { title: "Settings", description: "Connect Stripe with a read-only restricted key to replace the sample data.", alternates: { canonical: "/settings" } }

const perms = [["Subscriptions", "Read"], ["Customers", "Read"], ["Prices and Products", "Read"], ["Everything else", "None"]]

export default function SettingsPage() {
  const on = stripeEnabled()
  return (
    <div className="max-w-3xl space-y-4">
      <div>
        <h1 className="text-lg font-semibold tracking-[-0.01em]">Settings</h1>
        <p className="text-xs text-muted-foreground">Data source and integrations.</p>
      </div>
      <section className="border border-border bg-card p-4" aria-labelledby="stripe-h">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="stripe-h" className="text-[0.8125rem] font-semibold">Stripe</h2>
          <span className={`inline-flex items-center gap-1.5 text-xs ${on ? "text-up" : "text-muted-foreground"}`} data-testid="stripe-state"><span className={`size-1.5 rounded-full ${on ? "bg-emerald-600" : "bg-zinc-400"}`} />{on ? "Key configured" : "Not connected: showing sample data"}</span>
        </div>
        <p className="mt-2 text-[0.8125rem] text-muted-foreground">Quarterline reads subscriptions with a <strong className="font-medium text-foreground">restricted key</strong> that can only read. It never creates, changes or refunds anything, and the key stays on the server.</p>
        <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-[0.8125rem]">
          <li>In the Stripe Dashboard, open Developers → API keys → Create restricted key.</li>
          <li>Grant only these permissions:</li>
        </ol>
        <table className="mt-2 w-full max-w-sm text-xs">
          <tbody>
            {perms.map(([p, a]) => (
              <tr key={p} className="border-b border-border last:border-0"><th scope="row" className="py-1.5 text-left font-normal">{p}</th><td className="py-1.5 text-right font-medium">{a}</td></tr>
            ))}
          </tbody>
        </table>
        <ol start={3} className="mt-3 list-decimal space-y-1.5 pl-5 text-[0.8125rem]">
          <li>Set it as <code className="bg-muted px-1 font-mono text-xs">STRIPE_RESTRICTED_KEY</code> in the deployment&rsquo;s environment and redeploy.</li>
        </ol>
        <div className="mt-4"><StripeStatus /></div>
        <p className="mt-4 text-xs text-muted-foreground">Stripe keeps 30 days of events, so seat changes before that can&rsquo;t be rebuilt; current MRR, plan mix, customers and churn dates come straight from subscriptions.</p>
      </section>
      <section className="border border-border bg-card p-4" aria-labelledby="data-h">
        <h2 id="data-h" className="text-[0.8125rem] font-semibold">Sample dataset</h2>
        <p className="mt-2 text-[0.8125rem] text-muted-foreground">24 months of a fictional B2B SaaS on three plans, generated from a fixed seed: seasonal sign-ups, higher churn in the first months, seat expansion, upgrades, downgrades and win-backs. Company names are invented and domains use example.com.</p>
      </section>
    </div>
  )
}
