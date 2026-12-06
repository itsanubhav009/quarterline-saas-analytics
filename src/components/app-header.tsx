"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { CommandMenu } from "./command-menu"
import { ThemeToggle } from "./theme-toggle"

const tabs = [
  { href: "/", label: "Overview" },
  { href: "/customers", label: "Customers" },
  { href: "/cohorts", label: "Cohorts" },
  { href: "/settings", label: "Settings" },
]

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 text-[0.9375rem] font-semibold tracking-[-0.01em]">
      <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
        <rect width="20" height="20" rx="4" className="fill-foreground" />
        <path d="M5 15V5a10 10 0 0 1 10 10z" fill="#6366f1" />
        <path d="M5 15v-5a5 5 0 0 1 5 5z" fill="#c7d2fe" />
      </svg>
      Quarterline
    </span>
  )
}

export function AppHeader() {
  const path = usePathname()
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href))
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="mx-auto flex h-12 max-w-[90rem] items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="inline-flex min-h-11 items-center" aria-label="Quarterline overview">
          <Logo />
        </Link>
        <nav aria-label="Main" className="-mb-px hidden h-12 items-stretch md:flex">
          {tabs.map((t) => (
            <Link key={t.href} href={t.href} aria-current={active(t.href) ? "page" : undefined} className="inline-flex items-center border-b-2 border-transparent px-3 text-[0.8125rem] text-muted-foreground hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:font-medium aria-[current=page]:text-foreground">
              {t.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <CommandMenu />
          <ThemeToggle />
        </div>
      </div>
      <nav aria-label="Main" className="flex overflow-x-auto border-t border-border md:hidden">
        {tabs.map((t) => (
          <Link key={t.href} href={t.href} aria-current={active(t.href) ? "page" : undefined} className="inline-flex min-h-11 flex-1 items-center justify-center border-b-2 border-transparent px-3 text-[0.8125rem] text-muted-foreground aria-[current=page]:border-primary aria-[current=page]:font-medium aria-[current=page]:text-foreground">
            {t.label}
          </Link>
        ))}
      </nav>
    </header>
  )
}
