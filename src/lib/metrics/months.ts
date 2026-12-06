import { addMonths, format, parse } from "date-fns"

/** Months are plain "YYYY-MM" strings so they sort and compare as text. */
export const parseMonth = (m: string) => parse(m, "yyyy-MM", new Date(2000, 0, 1))
export const shiftMonth = (m: string, n: number) => format(addMonths(parseMonth(m), n), "yyyy-MM")
export const monthLabel = (m: string, long = false) => format(parseMonth(m), long ? "MMMM yyyy" : "MMM yy")

export function monthRange(start: string, end: string): string[] {
  const out: string[] = []
  for (let m = start; m <= end; m = shiftMonth(m, 1)) out.push(m)
  return out
}
export function monthsBetween(a: string, b: string) {
  const [ay, am] = a.split("-").map(Number)
  const [by, bm] = b.split("-").map(Number)
  return (by - ay) * 12 + (bm - am)
}
