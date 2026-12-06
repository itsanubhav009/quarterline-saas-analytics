import Link from "next/link"

export default function NotFound() {
  return (
    <div className="py-20">
      <p className="font-mono text-xs text-muted-foreground">404</p>
      <h1 className="mt-2 text-lg font-semibold">That page isn&rsquo;t in the ledger.</h1>
      <p className="mt-1 text-[0.8125rem] text-muted-foreground">It may have moved, or the customer ID is wrong.</p>
      <div className="mt-6 flex gap-2 text-[0.8125rem]">
        <Link href="/" className="inline-flex min-h-11 items-center bg-primary px-4 text-primary-foreground md:min-h-9">Overview</Link>
        <Link href="/customers" className="inline-flex min-h-11 items-center border border-border px-4 md:min-h-9">Customers</Link>
      </div>
    </div>
  )
}
