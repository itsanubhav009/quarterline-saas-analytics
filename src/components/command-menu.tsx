"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { MagnifyingGlassIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut } from "@/components/ui/command"
import type { Customer } from "@/lib/metrics/types"
import { money } from "@/lib/format"
import { useTheme } from "./theme-toggle"

export function CommandMenu() {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const { toggle } = useTheme()
  const [top, setTop] = useState<Customer[]>([])
  // The dataset is only loaded when the menu first opens, so pages don't pay for it at hydration.
  useEffect(() => {
    if (!open || top.length) return
    let live = true
    void import("@/lib/data").then(({ customers }) => live && setTop([...customers].sort((a, b) => b.mrr - a.mrr)))
    return () => {
      live = false
    }
  }, [open, top.length])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const go = (href: string) => {
    setOpen(false)
    router.push(href)
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="gap-2 text-muted-foreground" aria-label="Search customers and commands" data-testid="cmdk-open">
        <MagnifyingGlassIcon />
        <span className="hidden sm:inline">Search</span>
        <kbd className="hidden rounded border border-border px-1 font-mono text-[0.625rem] sm:inline">⌘K</kbd>
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen} title="Search Quarterline" description="Jump to a page or a customer">
        <Command>
        <CommandInput autoFocus placeholder="Search customers, pages, actions…" />
        <CommandList>
          <CommandEmpty>No results.</CommandEmpty>
          <CommandGroup heading="Pages">
            <CommandItem onSelect={() => go("/")}>Overview</CommandItem>
            <CommandItem onSelect={() => go("/customers")}>Customers</CommandItem>
            <CommandItem onSelect={() => go("/cohorts")}>Cohort retention</CommandItem>
            <CommandItem onSelect={() => go("/settings")}>Settings and Stripe</CommandItem>
            <CommandItem onSelect={() => { toggle(); setOpen(false) }}>Toggle dark mode<CommandShortcut>theme</CommandShortcut></CommandItem>
          </CommandGroup>
          <CommandGroup heading="Customers">
            {top.length === 0 && <p className="px-2 py-2 text-xs text-muted-foreground" role="status">Loading customers…</p>}
            {top.map((c) => (
              <CommandItem key={c.id} value={`${c.name} ${c.domain} ${c.id}`} onSelect={() => go(`/customers/${c.id}`)}>
                <span className="truncate">{c.name}</span>
                <CommandShortcut className="tabular">{c.status === "churned" ? "churned" : money(c.mrr)}</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}
