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

import { LoadingRegion, StateMessage } from "@/components/data-state"
import { Delta } from "@/components/delta"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatCurrency, formatNumber, t } from "@/i18n"
import type { RegionRow } from "@/lib/data/dashboard"
import type { DataState } from "@/lib/data/types"
import { cn } from "@/lib/utils"

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
})

const orDash = <T,>(value: number | null, format: (v: number) => T) =>
  value == null ? <span className="text-muted-foreground">—</span> : format(value)

const columnHelper = createColumnHelper<typeof features, RegionRow>()

const columns = columnHelper.columns([
  // Known region keys get a translated label; anything else shows as-is.
  columnHelper.accessor((row) => (t.regions as Record<string, string>)[row.region] ?? row.region, {
    id: "region",
    header: t.table.region,
  }),
  columnHelper.accessor("revenue", {
    header: t.table.revenue,
    cell: ({ getValue }) =>
      orDash(getValue(), (v) => formatCurrency(v, { maximumFractionDigits: 0 })),
    meta: { numeric: true },
  }),
  columnHelper.accessor("orders", {
    header: t.table.orders,
    cell: ({ getValue }) => orDash(getValue(), formatNumber),
    meta: { numeric: true },
  }),
  columnHelper.accessor("change", {
    header: t.table.change,
    cell: ({ getValue }) => orDash(getValue(), (v) => <Delta value={v} />),
    meta: { numeric: true },
  }),
])

// First and last columns line up with the card padding (DESIGN.md: Cards).
const CELL_PADDING = "px-2 first:pl-(--card-spacing) last:pr-(--card-spacing) md:px-3"

function isNumeric(meta: unknown) {
  return Boolean((meta as { numeric?: boolean } | undefined)?.numeric)
}

const LOADING_ROWS = 5
/** Height of the loading, empty and error states: the 5 loading rows. */
const STATE_HEIGHT = "h-42"

export function RegionTable({ state }: { state: DataState<RegionRow[]> }) {
  return (
    <Card className="shadow-xs">
      <CardHeader>
        <CardTitle>{t.table.title}</CardTitle>
      </CardHeader>
      {state.status === "ready" ? (
        <RegionTableContent data={state.data} />
      ) : state.status === "loading" ? (
        <CardContent>
          <LoadingRegion className={cn("flex flex-col gap-3", STATE_HEIGHT)}>
            {Array.from({ length: LOADING_ROWS }, (_, i) => (
              <Skeleton key={i} className="h-6" />
            ))}
          </LoadingRegion>
        </CardContent>
      ) : state.status === "unavailable" ? (
        // The page shows the error at the top; keep the frame so nothing jumps.
        <CardContent className={STATE_HEIGHT} />
      ) : (
        <CardContent>
          <StateMessage status={state.status} className={STATE_HEIGHT} />
        </CardContent>
      )}
    </Card>
  )
}

function RegionTableContent({ data }: { data: RegionRow[] }) {
  const [sorting, setSorting] = React.useState<SortingState>([{ id: "revenue", desc: true }])
  const table = useTable({
    features,
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
  })

  return (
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
                        numeric && "flex-row-reverse",
                      )}
                    >
                      <FlexRender header={header} />
                      {sorted === "asc" ? (
                        <ArrowUpIcon aria-label={t.table.sortAscending} className="size-3.5" />
                      ) : sorted === "desc" ? (
                        <ArrowDownIcon aria-label={t.table.sortDescending} className="size-3.5" />
                      ) : (
                        <ChevronsUpDownIcon
                          aria-hidden
                          className="hidden size-3.5 opacity-50 md:block"
                        />
                      )}
                    </button>
                  </TableHead>
                )
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow key={row.id}>
              {row.getAllCells().map((cell) => (
                <TableCell
                  key={cell.id}
                  className={cn(
                    CELL_PADDING,
                    isNumeric(cell.column.columnDef.meta) && "text-right tabular-nums",
                  )}
                >
                  <FlexRender cell={cell} />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </CardContent>
  )
}
