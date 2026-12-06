/** Server-renderable sparkline: a plain SVG path, no chart library. */
export function Spark({ data, tone = "indigo" }: { data: number[]; tone?: "indigo" | "up" | "down" }) {
  const cls = tone === "down" ? "text-red-600 dark:text-red-400" : tone === "up" ? "text-emerald-700 dark:text-emerald-400" : "text-indigo-600 dark:text-indigo-400"
  if (data.length < 2) return <div className="h-9" aria-hidden="true" />
  const min = Math.min(...data)
  const max = Math.max(...data)
  const span = max - min || 1
  const pts = data.map((v, i) => [(i / (data.length - 1)) * 100, 34 - ((v - min) / span) * 30])
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`).join("")
  return (
    <svg viewBox="0 0 100 36" preserveAspectRatio="none" className={`h-9 w-full ${cls}`} aria-hidden="true">
      <path d={`${line}L100,36L0,36Z`} fill="currentColor" fillOpacity="0.08" />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  )
}
