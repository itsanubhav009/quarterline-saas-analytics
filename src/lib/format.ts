const usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })
const usdCompact = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 })
export const money = (n: number) => usd0.format(n)
export const moneyCompact = (n: number) => (Math.abs(n) >= 10_000 ? usdCompact.format(n) : usd0.format(n))
export const signedMoney = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${usd0.format(Math.abs(n))}`
export const pct = (n: number, digits = 1) => `${(n * 100).toFixed(digits)}%`
export const signedPct = (n: number, digits = 1) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n * 100).toFixed(digits)}%`
