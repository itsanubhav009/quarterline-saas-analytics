"use client"

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts"
import type { Movements } from "@/lib/metrics/types"
import { moneyCompact, money, signedMoney } from "@/lib/format"

type Row = { name: string; short: string; base: number; value: number; kind: "total" | "up" | "down"; raw: number }

/** Start MRR → +new +expansion +reactivation −contraction −churned → end MRR, as a floating-bar waterfall. */
export function Waterfall({ start, end, mv }: { start: number; end: number; mv: Movements }) {
  const rows: Row[] = []
  let level = start
  rows.push({ name: "Start MRR", short: "Start", base: 0, value: start, kind: "total", raw: start })
  for (const [name, short, v] of [["New", "New", mv.new], ["Expansion", "Exp.", mv.expansion], ["Reactivation", "React.", mv.reactivation], ["Contraction", "Contr.", mv.contraction], ["Churned", "Churn", mv.churned]] as const) {
    const from = level
    level += v
    rows.push({ name, short, base: Math.min(from, level), value: Math.abs(v), kind: v >= 0 ? "up" : "down", raw: v })
  }
  rows.push({ name: "End MRR", short: "End", base: 0, value: end, kind: "total", raw: end })
  const min = Math.min(...rows.map((r) => r.base)) * 0.9

  return (
    <div className="h-64 w-full" role="img" aria-label={`MRR waterfall: start ${money(start)}, new ${signedMoney(mv.new)}, expansion ${signedMoney(mv.expansion)}, reactivation ${signedMoney(mv.reactivation)}, contraction ${signedMoney(mv.contraction)}, churned ${signedMoney(mv.churned)}, end ${money(end)}`} data-testid="waterfall">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 16, right: 4, bottom: 0, left: 4 }} barCategoryGap="22%">
          <CartesianGrid vertical={false} className="stroke-zinc-200 dark:stroke-zinc-800" />
          <XAxis dataKey="short" tickLine={false} axisLine={false} interval={0} tick={{ fontSize: 11 }} className="fill-zinc-500 text-xs" />
          <YAxis domain={[Math.floor(min / 1000) * 1000, "auto"]} tickFormatter={(v: number) => moneyCompact(v)} tickLine={false} axisLine={false} width={56} tick={{ fontSize: 11 }} className="fill-zinc-500" />
          <Tooltip
            cursor={{ className: "fill-zinc-100 dark:fill-zinc-900" }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const r = payload[0].payload as Row
              return (
                <div className="rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs shadow-md">
                  <p className="font-medium">{r.name}</p>
                  <p className="tabular text-muted-foreground">{r.kind === "total" ? money(r.raw) : signedMoney(r.raw)}</p>
                </div>
              )
            }}
          />
          <Bar dataKey="base" stackId="w" fill="transparent" isAnimationActive={false} />
          <Bar dataKey="value" stackId="w" isAnimationActive={false} radius={[2, 2, 0, 0]}>
            {rows.map((r) => (
              <Cell key={r.name} className={r.kind === "total" ? "fill-zinc-400 dark:fill-zinc-600" : r.kind === "up" ? "fill-indigo-600 dark:fill-indigo-400" : "fill-red-500 dark:fill-red-400"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
