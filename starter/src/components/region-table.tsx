"use client"

import * as React from "react"
import {
  createColumnHelper,
  createSortedRowModel,
  FlexRender,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type SortingState,
} from "@tanstack/react-table"
import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from "lucide-react"

import { Delta } from "@/components/delta"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatCurrency, formatNumber, t } from "@/i18n"
import type { RegionRow } from "@/lib/sample-data"
import { cn } from "@/lib/utils"

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
})

const columnHelper = createColumnHelper<typeof features, RegionRow>()

const columns = columnHelper.columns([
  columnHelper.accessor((row) => t.regions[row.id], {
    id: "region",
    header: t.table.region,
  }),
  columnHelper.accessor("revenue", {
    header: t.table.revenue,
    cell: ({ getValue }) => formatCurrency(getValue(), { maximumFractionDigits: 0 }),
    meta: { numeric: true },
  }),
  columnHelper.accessor("orders", {
    header: t.table.orders,
    cell: ({ getValue }) => formatNumber(getValue()),
    meta: { numeric: true },
  }),
  columnHelper.accessor("change", {
    header: t.table.change,
    cell: ({ getValue }) => <Delta value={getValue()} />,
    meta: { numeric: true },
  }),
])

// First and last columns line up with the card padding (DESIGN.md: Cards).
const CELL_PADDING = "px-2 first:pl-(--card-spacing) last:pr-(--card-spacing) md:px-3"

function isNumeric(meta: unknown) {
  return Boolean((meta as { numeric?: boolean } | undefined)?.numeric)
}

export function RegionTable({ data }: { data: RegionRow[] }) {
  const [sorting, setSorting] = React.useState<SortingState>([{ id: "revenue", desc: true }])
  const table = useTable({
    features,
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
  })

  return (
    <Card className="shadow-xs">
      <CardHeader>
        <CardTitle>{t.table.title}</CardTitle>
      </CardHeader>
      <CardContent className="px-0">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent">
                {headerGroup.headers.map((header) => {
                  const sorted = header.column.getIsSorted()
                  const numeric = isNumeric(header.column.columnDef.meta)
                  return (
                    <TableHead
                      key={header.id}
                      aria-sort={
                        sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none"
                      }
                      className={cn(CELL_PADDING, numeric && "text-right")}
                    >
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-sm font-medium text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                          numeric && "flex-row-reverse"
                        )}
                      >
                        <FlexRender header={header} />
                        {sorted === "asc" ? (
                          <ArrowUpIcon aria-label={t.table.sortAscending} className="size-3.5" />
                        ) : sorted === "desc" ? (
                          <ArrowDownIcon aria-label={t.table.sortDescending} className="size-3.5" />
                        ) : (
                          <ChevronsUpDownIcon aria-hidden className="hidden size-3.5 opacity-50 md:block" />
                        )}
                      </button>
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getAllCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        CELL_PADDING,
                        isNumeric(cell.column.columnDef.meta) && "text-right tabular-nums"
                      )}
                    >
                      <FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                  {t.table.empty}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
