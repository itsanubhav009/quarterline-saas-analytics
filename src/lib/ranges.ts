import { FIRST_MONTH, LAST_MONTH, OPENING_MONTH } from "./metrics/generate"
import { monthRange, shiftMonth } from "./metrics/months"

export const RANGES = ["3m", "6m", "12m", "24m", "ytd"] as const
export type RangeKey = (typeof RANGES)[number]
export const rangeLabel: Record<RangeKey, string> = { "3m": "Last 3 months", "6m": "Last 6 months", "12m": "Last 12 months", "24m": "Last 24 months", ytd: "Year to date" }

export function resolveRange(key: RangeKey) {
  const end = LAST_MONTH
  const start = key === "ytd" ? `${end.slice(0, 4)}-01` : shiftMonth(end, -(Number(key.replace("m", "")) - 1))
  const months = monthRange(start, end)
  const prevStart = shiftMonth(start, -months.length)
  const comparable = prevStart >= FIRST_MONTH
  return { start, end, months, prevStart, prevEnd: shiftMonth(start, -1), comparable, openingMonth: OPENING_MONTH }
}
