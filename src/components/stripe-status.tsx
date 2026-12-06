"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { money } from "@/lib/format"

type Status = { connected: boolean; reason?: string; subscriptions?: number; customers?: number; activeCustomers?: number; mrr?: number }

export function StripeStatus() {
  const [s, setS] = useState<Status | null>(null)
  const [busy, setBusy] = useState(false)
  const test = async () => {
    setBusy(true)
    try {
      setS(await (await fetch("/api/stripe/status")).json())
    } catch {
      setS({ connected: false, reason: "Couldn't reach the server." })
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="space-y-3">
      <Button onClick={test} disabled={busy} data-testid="stripe-test">{busy ? "Testing…" : "Test connection"}</Button>
      {s && (
        <p role="status" className={`border px-3 py-2 text-xs ${s.connected ? "border-emerald-600/30 bg-up-wash text-up" : "border-border bg-muted text-muted-foreground"}`} data-testid="stripe-result">
          {s.connected ? `Connected: ${s.subscriptions} subscriptions, ${s.activeCustomers} active customers, ${money(s.mrr ?? 0)} MRR.` : `Not connected. ${s.reason}`}
        </p>
      )}
    </div>
  )
}
