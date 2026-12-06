"use client"

import { useMemo } from "react"
import Link from "next/link"
import { AreaChart } from "@/components/tremor/AreaChart"
import { DonutChart } from "@/components/tremor/DonutChart"
import { BarList } from "@/components/tremor/BarList"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Heatmap } from "@/components/heatmap"
import { customers, events, LAST_MONTH } from "@/lib/data"
import { activeAt, arpu, cohorts, kpisAt, logoChurnRate, movements, mrrAt, mrrSeries, nrr, pctChange, revenueByPlan } from "@/lib/metrics/compute"
import { plans } from "@/lib/metrics/generate"
import { monthLabel, monthRange, shiftMonth } from "@/lib/metrics/months"
import type { Movements, PlanId } from "@/lib/metrics/types"
import { RANGES, rangeLabel, resolveRange, type RangeKey } from "@/lib/ranges"
import { useUrlParam } from "@/lib/use-url-param"
import { money, moneyCompact, pct, signedMoney } from "@/lib/format"
import { KpiCard } from "./kpi-card"
import { Waterfall } from "./waterfall"

function Panel({ title, sub, action, children, className = "", testId }: { title: string; sub?: string; action?: React.ReactNode; children: React.ReactNode; className?: string; testId?: string }) {
  return (
    <section className={`min-w-0 border border-border bg-card p-4 ${className}`} aria-label={title} data-testid={testId}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-[0.8125rem] font-semibold">{title}</h2>
          {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
        </div>
        {action}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  )
}

export function Overview() {
  const [range, setRange] = useUrlParam<RangeKey>("range", "12m", RANGES)
  const [cmp, setCmp] = useUrlParam<"1" | "0">("compare", "1", ["1", "0"])
  const r = resolveRange(range)
  const compare = cmp === "1" && r.comparable

  const data = useMemo(() => {
    const k = kpisAt(customers, events, r.end)
    const kPrev = kpisAt(customers, events, r.prevEnd)
    const series = mrrSeries(events, r.months)
    const prevSeries = r.comparable ? mrrSeries(events, monthRange(r.prevStart, r.prevEnd)) : []
    const nrrS = r.months.map((m) => nrr(customers, m))
    const churnS = r.months.map((m) => logoChurnRate(customers, m))
    const arpuS = r.months.map((m, i) => arpu(series[i], activeAt(customers, m)))
    const total: Movements = { new: 0, expansion: 0, contraction: 0, churned: 0, reactivation: 0, net: 0 }
    const monthly = r.months.map((m) => {
      const mv = movements(events, m)
      for (const key of Object.keys(total) as (keyof Movements)[]) total[key] += mv[key]
      return { month: m, ...mv, mrr: mrrAt(events, m) }
    })
    const byPlan = revenueByPlan(customers, r.end)
    const planCustomers = (p: PlanId) => customers.filter((c) => c.status === "active" && c.plan === p).length
    const cohortMonths = monthRange(shiftMonth(r.end, -11), r.end)
    const recent = events.filter((e) => e.month === LAST_MONTH && e.type !== "opening").sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 7)
    return { k, kPrev, series, prevSeries, nrrS, churnS, arpuS, total, monthly, byPlan, planCustomers, cohortRows: cohorts(customers, cohortMonths, r.end, "logo"), recent, startMrr: mrrAt(events, r.prevEnd) }
  }, [r.end, r.prevEnd, r.prevStart, r.comparable, r.months])

  const chartData = r.months.map((m, i) => ({ month: monthLabel(m), MRR: data.series[i], ...(compare ? { "Previous period": data.prevSeries[i] } : {}) }))
  const changeLabel = r.comparable || range !== "24m" ? `vs ${monthLabel(r.prevEnd, true)}` : "vs opening"
  const planRows = (Object.keys(plans) as PlanId[]).map((p) => ({ name: plans[p].name, value: data.byPlan[p] }))
  const growth = pctChange(data.k.mrr, data.startMrr)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-[-0.01em]">Revenue overview</h1>
          <p className="text-xs text-muted-foreground">Data through {monthLabel(LAST_MONTH, true)} · sample dataset · all figures USD</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Select value={range} onValueChange={(v) => v && setRange(v as RangeKey)}>
            <SelectTrigger className="w-40" aria-label="Date range" data-testid="range">
              <SelectValue>{rangeLabel[range]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {RANGES.map((k) => <SelectItem key={k} value={k}>{rangeLabel[k]}</SelectItem>)}
            </SelectContent>
          </Select>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <Switch checked={compare} disabled={!r.comparable} onCheckedChange={(c) => setCmp(c ? "1" : "0")} aria-label="Compare to previous period" data-testid="compare" />
            Compare to previous period
          </label>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5" data-testid="kpis">
        <KpiCard testId="kpi-mrr" label="MRR" value={money(data.k.mrr)} change={pctChange(data.k.mrr, data.kPrev.mrr)} changeLabel={changeLabel} spark={data.series} hint="Monthly recurring revenue at the end of the period" />
        <KpiCard testId="kpi-arr" label="ARR" value={moneyCompact(data.k.arr)} change={pctChange(data.k.arr, data.kPrev.arr)} changeLabel={changeLabel} spark={data.series} hint="MRR × 12" />
        <KpiCard points testId="kpi-nrr" label="Net revenue retention" value={pct(data.k.nrr)} change={data.kPrev.nrr ? data.k.nrr - data.kPrev.nrr : 0} changeLabel={`trailing 12 mo · ${changeLabel}`} spark={data.nrrS} hint="MRR now from customers paying 12 months ago ÷ what they paid then" />
        <KpiCard points testId="kpi-churn" label="Logo churn" value={pct(data.k.logoChurn)} change={data.k.logoChurn - data.kPrev.logoChurn} goodWhenUp={false} changeLabel={`monthly · ${changeLabel}`} spark={data.churnS} hint="Customers lost in the month ÷ customers at its start" />
        <KpiCard testId="kpi-arpu" label="ARPU" value={money(data.k.arpu)} change={pctChange(data.k.arpu, data.kPrev.arpu)} changeLabel={`${data.k.active} customers`} spark={data.arpuS} hint="MRR ÷ active customers" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="MRR trend" sub={`${rangeLabel[range]} · ${growth >= 0 ? "+" : ""}${pct(growth)} over the period`} testId="trend">
          <AreaChart className="h-64" data={chartData} index="month" categories={compare ? ["MRR", "Previous period"] : ["MRR"]} colors={["indigo", "zinc"]} valueFormatter={(v) => moneyCompact(v)} yAxisWidth={60} fill="gradient" showLegend={compare} legendPosition="right" autoMinValue />
        </Panel>
        <Panel title="MRR movements" sub={`${monthLabel(r.start)} – ${monthLabel(r.end)} · net ${signedMoney(data.total.net)}`} testId="movements">
          <Waterfall start={data.startMrr} end={data.k.mrr} mv={data.total} />
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1fr] xl:grid-cols-[1fr_1.6fr]">
        <Panel title="Revenue by plan" sub={`MRR in ${monthLabel(r.end, true)}`} testId="by-plan">
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
            <DonutChart className="mx-auto h-40 w-40" data={planRows} category="name" value="value" colors={["indigoSoft", "indigo", "zinc"]} valueFormatter={(v) => moneyCompact(v)} showLabel label={moneyCompact(data.k.mrr)} />
            <div>
              <BarList data={planRows.map((p, i) => ({ ...p, name: `${p.name} · ${data.planCustomers((Object.keys(plans) as PlanId[])[i])} customers` }))} valueFormatter={(v) => money(v)} />
            </div>
          </div>
        </Panel>
        <Panel title="Monthly movements" sub="New, expansion and reactivation add MRR; contraction and churn remove it" testId="movements-table">
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Monthly MRR movements">
            <table className="tabular w-full min-w-[34rem] text-right text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th scope="col" className="py-1.5 text-left font-medium">Month</th>
                  <th scope="col" className="py-1.5 font-medium">New</th>
                  <th scope="col" className="py-1.5 font-medium">Expansion</th>
                  <th scope="col" className="py-1.5 font-medium">Reactiv.</th>
                  <th scope="col" className="py-1.5 font-medium">Contraction</th>
                  <th scope="col" className="py-1.5 font-medium">Churned</th>
                  <th scope="col" className="py-1.5 font-medium">Net</th>
                  <th scope="col" className="py-1.5 font-medium">MRR</th>
                </tr>
              </thead>
              <tbody>
                {data.monthly.slice(-6).reverse().map((m) => (
                  <tr key={m.month} className="border-b border-border/60 last:border-0">
                    <th scope="row" className="py-1.5 text-left font-medium">{monthLabel(m.month)}</th>
                    <td className="py-1.5 text-up">{signedMoney(m.new)}</td>
                    <td className="py-1.5 text-up">{signedMoney(m.expansion)}</td>
                    <td className="py-1.5 text-up">{signedMoney(m.reactivation)}</td>
                    <td className="py-1.5 text-down">{signedMoney(m.contraction)}</td>
                    <td className="py-1.5 text-down">{signedMoney(m.churned)}</td>
                    <td className={`py-1.5 font-medium ${m.net >= 0 ? "text-up" : "text-down"}`}>{signedMoney(m.net)}</td>
                    <td className="py-1.5">{money(m.mrr)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Logo retention by cohort" sub="Share of each month's new customers still paying" action={<Link href="/cohorts" className="text-xs font-medium text-accent-text hover:underline">Full cohort view →</Link>} testId="cohort-preview">
          <Heatmap rows={data.cohortRows} columns={12} metric="logo" compact />
        </Panel>
        <Panel title={`Largest changes in ${monthLabel(LAST_MONTH, true)}`} testId="recent">
          <ul className="divide-y divide-border">
            {data.recent.map((e, i) => {
              const c = customers.find((x) => x.id === e.customerId)!
              return (
                <li key={`${e.customerId}-${i}`} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <Link href={`/customers/${c.id}`} className="block truncate text-[0.8125rem] font-medium hover:underline">{c.name}</Link>
                    <p className="truncate text-xs text-muted-foreground">{e.note}</p>
                  </div>
                  <span className={`tabular shrink-0 text-xs font-medium ${e.delta >= 0 ? "text-up" : "text-down"}`}>{signedMoney(e.delta)}</span>
                </li>
              )
            })}
          </ul>
        </Panel>
      </div>
    </div>
  )
}
