"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { flexRender, getCoreRowModel, getFilteredRowModel, getPaginationRowModel, getSortedRowModel, useReactTable, type ColumnDef, type SortingState, type VisibilityState, type ColumnFiltersState } from "@tanstack/react-table"
import { CaretDownIcon, CaretUpIcon, DownloadSimpleIcon, SlidersHorizontalIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { customers } from "@/lib/data"
import { plans } from "@/lib/metrics/generate"
import { monthLabel } from "@/lib/metrics/months"
import type { Customer, PlanId } from "@/lib/metrics/types"
import { money } from "@/lib/format"

type Row = Customer & { lastChange: string; lastNote: string }
const rows: Row[] = customers.map((c) => {
  const last = c.events.at(-1)!
  return { ...c, lastChange: last.month, lastNote: last.note }
})
const countries = [...new Set(customers.map((c) => c.country))].sort()

const columns: ColumnDef<Row>[] = [
  { accessorKey: "name", header: "Customer", cell: ({ row }) => <span><Link href={`/customers/${row.original.id}`} className="font-medium hover:underline" onClick={(e) => e.stopPropagation()}>{row.original.name}</Link><span className="block text-[0.6875rem] text-muted-foreground">{row.original.domain}</span></span>, enableHiding: false },
  { accessorKey: "plan", header: "Plan", cell: ({ getValue }) => <Badge variant="outline" className="font-normal">{plans[getValue<PlanId>()].name}</Badge>, filterFn: (row, id, value: string[]) => !value.length || value.includes(row.getValue(id)) },
  { accessorKey: "mrr", header: "MRR", cell: ({ getValue }) => <span className="tabular">{money(getValue<number>())}</span>, meta: { right: true } },
  { accessorKey: "seats", header: "Seats", cell: ({ getValue }) => <span className="tabular">{getValue<number>()}</span>, meta: { right: true } },
  { accessorKey: "status", header: "Status", cell: ({ getValue }) => (getValue() === "active" ? <span className="inline-flex items-center gap-1.5 text-xs"><span className="size-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />Active</span> : <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><span className="size-1.5 rounded-full bg-zinc-400" />Churned</span>), filterFn: (row, id, value: string) => !value || value === "all" || row.getValue(id) === value },
  { accessorKey: "country", header: "Country", filterFn: (row, id, value: string[]) => !value.length || value.includes(row.getValue(id)) },
  { accessorKey: "industry", header: "Industry" },
  { accessorKey: "signupMonth", header: "Signed up", cell: ({ getValue }) => <span className="tabular">{monthLabel(getValue<string>())}</span> },
  { accessorKey: "lastChange", header: "Last change", cell: ({ row }) => <span className="block max-w-56 truncate text-xs text-muted-foreground" title={row.original.lastNote}>{monthLabel(row.original.lastChange)} · {row.original.lastNote}</span> },
]

const csvEscape = (v: unknown) => {
  const s = String(v ?? "")
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function CustomersTable() {
  const router = useRouter()
  const [sorting, setSorting] = useState<SortingState>([{ id: "mrr", desc: true }])
  const [globalFilter, setGlobalFilter] = useState("")
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([{ id: "status", value: "active" }])
  const [visibility, setVisibility] = useState<VisibilityState>({ industry: false })
  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting, globalFilter, columnFilters, columnVisibility: visibility },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setVisibility,
    globalFilterFn: (row, _id, value: string) => `${row.original.name} ${row.original.domain} ${row.original.id}`.toLowerCase().includes(value.toLowerCase()),
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 25 } },
  })
  const filterOf = <T,>(id: string, fallback: T) => (columnFilters.find((f) => f.id === id)?.value as T) ?? fallback
  const setFilter = (id: string, value: unknown) => setColumnFilters((fs) => [...fs.filter((f) => f.id !== id), { id, value }])
  const planFilter = filterOf<string[]>("plan", [])
  const countryFilter = filterOf<string[]>("country", [])
  const status = filterOf<string>("status", "all")
  const filteredCount = table.getFilteredRowModel().rows.length
  const filteredMrr = useMemo(() => table.getFilteredRowModel().rows.reduce((s, r) => s + r.original.mrr, 0), [table, sorting, globalFilter, columnFilters]) // eslint-disable-line react-hooks/exhaustive-deps

  const exportCsv = () => {
    const visible = table.getVisibleLeafColumns().map((c) => c.id)
    const header = ["id", ...visible]
    const lines = table.getFilteredRowModel().rows.map((r) => header.map((h) => csvEscape(h === "plan" ? plans[r.original.plan].name : (r.original as Record<string, unknown>)[h])).join(","))
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `quarterline-customers-${filteredCount}.csv`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  }

  return (
    <div className="border border-border bg-card">
      <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
        <Input value={globalFilter} onChange={(e) => setGlobalFilter(e.target.value)} placeholder="Search name, domain or ID" aria-label="Search customers" className="w-full sm:w-64" data-testid="customer-search" />
        <ToggleGroup value={[status]} onValueChange={(v) => v[0] && setFilter("status", v[0])} variant="outline" size="sm" aria-label="Status">
          <ToggleGroupItem value="all" data-testid="status-all">All</ToggleGroupItem>
          <ToggleGroupItem value="active" data-testid="status-active">Active</ToggleGroupItem>
          <ToggleGroupItem value="churned" data-testid="status-churned">Churned</ToggleGroupItem>
        </ToggleGroup>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" size="sm" data-testid="plan-filter" />}>Plan{planFilter.length ? ` · ${planFilter.length}` : ""}</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuGroup>
              <DropdownMenuLabel>Plan</DropdownMenuLabel>
              {(Object.keys(plans) as PlanId[]).map((p) => (
                <DropdownMenuCheckboxItem key={p} checked={planFilter.includes(p)} onCheckedChange={(c) => setFilter("plan", c ? [...planFilter, p] : planFilter.filter((x) => x !== p))}>{plans[p].name}</DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" size="sm" data-testid="country-filter" />}>Country{countryFilter.length ? ` · ${countryFilter.length}` : ""}</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuGroup>
              <DropdownMenuLabel>Country</DropdownMenuLabel>
              {countries.map((c) => (
                <DropdownMenuCheckboxItem key={c} checked={countryFilter.includes(c)} onCheckedChange={(on) => setFilter("country", on ? [...countryFilter, c] : countryFilter.filter((x) => x !== c))}>{c}</DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <div className="ml-auto flex gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" size="sm" data-testid="columns" />}><SlidersHorizontalIcon /> Columns</DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Show columns</DropdownMenuLabel>
                {table.getAllLeafColumns().filter((c) => c.getCanHide()).map((c) => (
                  <DropdownMenuCheckboxItem key={c.id} checked={c.getIsVisible()} onCheckedChange={(v) => c.toggleVisibility(!!v)}>{String(c.columnDef.header)}</DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button size="sm" onClick={exportCsv} data-testid="export-csv"><DownloadSimpleIcon /> Export CSV</Button>
        </div>
      </div>
      <p className="border-b border-border px-3 py-2 text-xs text-muted-foreground" role="status" data-testid="table-summary">
        <span className="tabular font-medium text-foreground">{filteredCount}</span> customers · <span className="tabular font-medium text-foreground">{money(filteredMrr)}</span> MRR
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[56rem] text-[0.8125rem]" data-testid="customers-table">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-border">
                {hg.headers.map((h) => {
                  const right = (h.column.columnDef.meta as { right?: boolean } | undefined)?.right
                  const sorted = h.column.getIsSorted()
                  return (
                    <th key={h.id} scope="col" aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none"} className={`px-3 py-2 text-xs font-medium text-muted-foreground ${right ? "text-right" : "text-left"}`}>
                      <button type="button" onClick={h.column.getToggleSortingHandler()} className={`inline-flex min-h-7 items-center gap-1 hover:text-foreground ${right ? "flex-row-reverse" : ""}`}>
                        {flexRender(h.column.columnDef.header, h.getContext())}
                        {sorted === "asc" ? <CaretUpIcon className="size-3" /> : sorted === "desc" ? <CaretDownIcon className="size-3" /> : null}
                      </button>
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} onClick={() => router.push(`/customers/${row.original.id}`)} className="cursor-pointer border-b border-border/60 last:border-0 hover:bg-muted/60" data-testid="customer-row">
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className={`px-3 py-2 ${(cell.column.columnDef.meta as { right?: boolean } | undefined)?.right ? "text-right" : ""}`}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {filteredCount === 0 && <p className="p-8 text-center text-sm text-muted-foreground">No customers match these filters.</p>}
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-border p-3 text-xs text-muted-foreground">
        <span className="tabular">Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}</span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Previous</Button>
          <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} data-testid="next-page">Next</Button>
        </div>
      </div>
    </div>
  )
}
