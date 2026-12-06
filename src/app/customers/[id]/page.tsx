import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowDownRightIcon, ArrowUpRightIcon, PlusIcon, XIcon, ArrowCounterClockwiseIcon, FlagIcon } from "@phosphor-icons/react/dist/ssr"
import { Badge } from "@/components/ui/badge"
import { CustomerMrrChart } from "@/components/customers/customer-mrr-chart"
import { customerById, customers, LAST_MONTH } from "@/lib/data"
import { customerMrrAt } from "@/lib/metrics/compute"
import { plans, OPENING_MONTH } from "@/lib/metrics/generate"
import { monthLabel, monthRange, monthsBetween } from "@/lib/metrics/months"
import type { EventType } from "@/lib/metrics/types"
import { money, signedMoney } from "@/lib/format"

export function generateStaticParams() {
  return [...customers].sort((a, b) => b.mrr - a.mrr).slice(0, 40).map((c) => ({ id: c.id }))
}

export async function generateMetadata({ params }: PageProps<"/customers/[id]">): Promise<Metadata> {
  const c = customerById.get((await params).id)
  if (!c) return {}
  return { title: c.name, description: `${c.name}: ${plans[c.plan].name} plan, subscription timeline and MRR history.`, alternates: { canonical: `/customers/${c.id}` } }
}

const icon: Record<EventType, React.ReactNode> = {
  opening: <FlagIcon />,
  new: <PlusIcon />,
  expansion: <ArrowUpRightIcon />,
  contraction: <ArrowDownRightIcon />,
  churn: <XIcon />,
  reactivation: <ArrowCounterClockwiseIcon />,
}
const label: Record<EventType, string> = { opening: "Existing customer", new: "New", expansion: "Expansion", contraction: "Contraction", churn: "Churned", reactivation: "Reactivated" }

export default async function CustomerPage({ params }: PageProps<"/customers/[id]">) {
  const c = customerById.get((await params).id)
  if (!c) notFound()
  const from = c.signupMonth < OPENING_MONTH ? OPENING_MONTH : c.signupMonth
  const months = monthRange(from, LAST_MONTH)
  const chart = months.map((m) => ({ month: monthLabel(m), MRR: customerMrrAt(c, m) }))
  const ltv = months.reduce((s, m) => s + customerMrrAt(c, m), 0)
  const tenure = monthsBetween(c.signupMonth, c.status === "active" ? LAST_MONTH : c.events.at(-1)!.month)

  return (
    <div className="space-y-4">
      <Link href="/customers" className="inline-flex min-h-11 items-center text-xs text-muted-foreground hover:text-foreground md:min-h-0">← All customers</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-[-0.01em]" data-testid="customer-name">{c.name}</h1>
          <p className="text-xs text-muted-foreground">{c.domain} · {c.country} · {c.industry} · <span className="font-mono">{c.id}</span></p>
        </div>
        <div className="flex gap-2">
          <Badge variant="outline">{plans[c.plan].name}</Badge>
          <Badge variant={c.status === "active" ? "default" : "secondary"}>{c.status === "active" ? "Active" : "Churned"}</Badge>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Current MRR", money(c.mrr)],
          ["Seats", String(c.seats)],
          ["Revenue to date", money(ltv)],
          ["Tenure", `${tenure} month${tenure === 1 ? "" : "s"}`],
        ].map(([k, v]) => (
          <div key={k} className="border border-border bg-card p-3.5">
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd className="tabular mt-1 text-lg font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="border border-border bg-card p-4" aria-labelledby="mrr-h">
          <h2 id="mrr-h" className="text-[0.8125rem] font-semibold">MRR history</h2>
          <div className="mt-3"><CustomerMrrChart data={chart} /></div>
        </section>
        <section className="border border-border bg-card p-4" aria-labelledby="tl-h">
          <h2 id="tl-h" className="text-[0.8125rem] font-semibold">Subscription timeline</h2>
          <ol className="mt-3 space-y-0" data-testid="timeline">
            {[...c.events].reverse().map((e, i) => (
              <li key={i} className="relative flex gap-3 pb-4 last:pb-0">
                <span className={`relative z-10 inline-flex size-7 flex-none items-center justify-center rounded-full border border-border bg-background [&_svg]:size-3.5 ${e.type === "churn" || e.type === "contraction" ? "text-down" : "text-accent-text"}`}>{icon[e.type]}</span>
                {i < c.events.length - 1 && <span className="absolute left-3.5 top-7 h-[calc(100%-1.75rem)] w-px bg-border" aria-hidden="true" />}
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-baseline justify-between gap-2 text-[0.8125rem]">
                    <span className="font-medium">{label[e.type]}</span>
                    <span className={`tabular text-xs font-medium ${e.delta >= 0 ? "text-up" : "text-down"}`}>{e.type === "opening" ? money(e.after) : signedMoney(e.delta)}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">{monthLabel(e.month, true)} · {e.note}</p>
                  <p className="tabular text-[0.6875rem] text-muted-foreground">MRR after: {money(e.after)} · {plans[e.plan].name}, {e.seats} seat{e.seats === 1 ? "" : "s"}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  )
}
