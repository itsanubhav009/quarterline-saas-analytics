"use client"

import { Area, AreaChart, ResponsiveContainer, YAxis } from "recharts"

export function Spark({ data, tone = "indigo" }: { data: number[]; tone?: "indigo" | "up" | "down" }) {
  const rows = data.map((v, i) => ({ i, v }))
  // Recharts sets stroke/fill attributes on the path itself, so colour comes through currentColor.
  const cls = tone === "down" ? "text-red-600 dark:text-red-400" : tone === "up" ? "text-emerald-700 dark:text-emerald-400" : "text-indigo-600 dark:text-indigo-400"
  return (
    <div className={`h-9 w-full ${cls}`} aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={rows} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Area dataKey="v" type="monotone" strokeWidth={1.5} stroke="currentColor" fill="currentColor" fillOpacity={0.08} isAnimationActive={false} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
