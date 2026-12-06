import type { Metadata } from "next"
import { CustomersTable } from "@/components/customers/customers-table"

export const metadata: Metadata = { title: "Customers", description: "Every customer with plan, MRR, seats and status. Search, filter, sort and export to CSV.", alternates: { canonical: "/customers" } }

export default function CustomersPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold tracking-[-0.01em]">Customers</h1>
        <p className="text-xs text-muted-foreground">Click a row for the subscription timeline. Export respects your filters and visible columns.</p>
      </div>
      <CustomersTable />
    </div>
  )
}
