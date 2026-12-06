import type { Cohort } from "@/lib/metrics/compute"
import { monthLabel } from "@/lib/metrics/months"

/** Cohort retention grid. The heat scale stops at indigo-400 (light) / indigo-600 (dark) so one text colour stays AA across it. */
export function Heatmap({ rows, columns, metric, compact = false }: { rows: Cohort[]; columns: number; metric: "logo" | "revenue"; compact?: boolean }) {
  const cell = compact ? "h-7 min-w-9 text-[0.625rem]" : "h-8 min-w-11 text-[0.6875rem]"
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={`${metric === "logo" ? "Logo" : "Revenue"} retention by sign-up cohort`}>
      <table className="w-full border-separate border-spacing-0.5 text-right" data-testid="heatmap">
        <thead>
          <tr className="text-[0.6875rem] text-muted-foreground">
            <th scope="col" className="sticky left-0 z-10 bg-card pr-2 text-left font-medium">Cohort</th>
            <th scope="col" className="pr-2 font-medium">Size</th>
            {Array.from({ length: columns }, (_, k) => <th key={k} scope="col" className="px-1 text-center font-medium">M{k}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.month}>
              <th scope="row" className="sticky left-0 z-10 whitespace-nowrap bg-card pr-2 text-left text-xs font-medium">{monthLabel(r.month)}</th>
              <td className="tabular pr-2 text-xs text-muted-foreground">{r.size}</td>
              {r.retention.slice(0, columns).map((v, k) => {
                if (v == null) return <td key={k} className={cell} />
                const t = Math.max(0, Math.min(1, metric === "revenue" ? (v - 0.4) / 0.8 : (v - 0.3) / 0.7))
                return (
                  <td key={k} className={`${cell} tabular text-center font-medium text-zinc-900 dark:text-zinc-100`} style={{ background: `color-mix(in oklab, var(--ql-heat-1) ${Math.round(t * 100)}%, var(--ql-heat-0))` }} title={`${monthLabel(r.month, true)} cohort, month ${k}: ${(v * 100).toFixed(1)}%`}>
                    {Math.round(v * 100)}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
