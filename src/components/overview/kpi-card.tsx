import { Spark } from "./spark"
import { signedPct } from "@/lib/format"

export function KpiCard({ label, value, change, changeLabel, spark, goodWhenUp = true, hint, testId, points = false }: { label: string; value: string; change: number; changeLabel: string; spark: number[]; goodWhenUp?: boolean; hint: string; testId?: string; points?: boolean }) {
  const good = goodWhenUp ? change >= 0 : change <= 0
  return (
    <div className="flex flex-col border border-border bg-card p-3.5" data-testid={testId}>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground" title={hint}>{label}</p>
        <span className={`tabular whitespace-nowrap rounded-sm px-1.5 py-0.5 text-[0.6875rem] font-medium ${good ? "bg-up-wash text-up" : "bg-down-wash text-down"}`}>{points ? `${signedPct(change).replace("%", "")} pts` : signedPct(change)}</span>
      </div>
      <p className="tabular mt-1.5 text-[1.375rem] font-semibold leading-none tracking-[-0.02em]" data-testid={testId ? `${testId}-value` : undefined}>{value}</p>
      <p className="mt-1 text-[0.6875rem] text-muted-foreground">{changeLabel}</p>
      <div className="mt-2"><Spark data={spark} tone={good ? "indigo" : "down"} /></div>
    </div>
  )
}
