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
import { Sparkline } from "@/components/sparkline"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatCurrency, formatNumber, formatPercent, t } from "@/i18n"
import { computeMetricSeries, type DailyData, type RegionRow } from "@/lib/data/dashboard"
import type { DataState } from "@/lib/data/types"
import { regionLabel } from "@/lib/labels"
import { cn } from "@/lib/utils"

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
})

const orDash = <T,>(value: number | null, format: (v: number) => T) =>
  value == null ? <span className="text-muted-foreground">—</span> : format(value)

const columnHelper = createColumnHelper<typeof features, RegionRow>()

type ColumnMeta = { numeric?: boolean; className?: string }

/** Share and trend are extra detail: hidden on phones. */
const WIDE_ONLY = "hidden md:table-cell"

function makeColumns(
  total: number,
  maxShare: number,
  daily: DataState<DailyData>,
  selected: string | null
) {
  return columnHelper.columns([
    columnHelper.accessor((row) => regionLabel(row.region), {
      id: "region",
      header: t.table.region,
      // A real button so the filter works from the keyboard; the row's click handler does the work.
      cell: ({ getValue, row }) => (
        <button
          type="button"
          aria-pressed={row.original.region === selected}
          aria-label={t.table.select(getValue())}
          className="-mx-1 rounded-sm px-1 text-left font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {getValue()}
        </button>
      ),
    }),
    columnHelper.accessor("revenue", {
      header: t.table.revenue,
      cell: ({ getValue }) =>
        orDash(getValue(), (v) => formatCurrency(v, { maximumFractionDigits: 0 })),
      meta: { numeric: true } satisfies ColumnMeta,
    }),
    // A thin bar beside the number; the largest share fills the bar
    // (DESIGN.md: Bars in tables).
    columnHelper.accessor((row) => (row.revenue == null || !total ? null : row.revenue / total), {
      id: "share",
      header: t.table.share,
      cell: ({ getValue }) =>
        orDash(getValue(), (v) => (
          <div className="flex items-center justify-end gap-2">
            <div aria-hidden className="h-1.5 w-16 rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-chart-1"
                style={{ width: `${(v / maxShare) * 100}%` }}
              />
            </div>
            <span className="w-12">{formatPercent(v, { minimumFractionDigits: 1 })}</span>
          </div>
        )),
      meta: { numeric: true, className: WIDE_ONLY } satisfies ColumnMeta,
    }),
    columnHelper.accessor("orders", {
      header: t.table.orders,
      cell: ({ getValue }) => orDash(getValue(), formatNumber),
      meta: { numeric: true } satisfies ColumnMeta,
    }),
    columnHelper.accessor("change", {
      header: t.table.change,
      cell: ({ getValue }) => orDash(getValue(), (v) => <Delta value={v} />),
      meta: { numeric: true } satisfies ColumnMeta,
    }),
    columnHelper.display({
      id: "trend",
      header: t.table.trend,
      cell: ({ row }) =>
        daily.status === "ready" ? (
          <Sparkline
            className="ml-auto h-7 w-24"
            data={computeMetricSeries(daily.data, "revenue", row.original.region)}
            label={t.kpi.trend(regionLabel(row.original.region))}
          />
        ) : null,
      meta: { numeric: true, className: WIDE_ONLY } satisfies ColumnMeta,
    }),
  ])
}

// First and last columns line up with the card padding (DESIGN.md: Cards).
const CELL_PADDING = "px-2 first:pl-(--card-spacing) last:pr-(--card-spacing) md:px-3"

const metaOf = (meta: unknown) => (meta ?? {}) as ColumnMeta

const LOADING_ROWS = 5
/** Height of the loading, empty and error states: the 5 loading rows. */
const STATE_HEIGHT = "h-42"

/** "North brings in 26% of revenue": the conclusion as the title. */
function headline(rows: RegionRow[], total: number) {
  const top = rows.reduce<RegionRow | null>(
    (best, row) => (row.revenue != null && (best?.revenue == null || row.revenue > best.revenue) ? row : best),
    null
  )
  if (!top?.revenue || !total) return t.table.title
  return t.table.headline(regionLabel(top.region), formatPercent(top.revenue / total, { maximumFractionDigits: 0 }))
}

/**
 * Revenue by region. Selecting a row filters the whole screen to that region;
 * selecting it again clears the filter (`onSelect(null)`).
 */
export function RegionTable({
  state,
  daily,
  region,
  onSelect,
}: {
  state: DataState<RegionRow[]>
  daily: DataState<DailyData>
  region: string | null
  onSelect: (region: string | null) => void
}) {
  const total =
    state.status === "ready" ? state.data.reduce((a, r) => a + (r.revenue ?? 0), 0) : 0
  return (
    <Card className="shadow-xs">
      <CardHeader>
        <CardTitle>{state.status === "ready" ? headline(state.data, total) : t.table.title}</CardTitle>
        <CardDescription>{t.table.description}</CardDescription>
      </CardHeader>
      {state.status === "ready" ? (
        <RegionTableContent
          data={state.data}
          columns={makeColumns(
            total,
            Math.max(...state.data.map((r) => (r.revenue ?? 0) / (total || 1))),
            daily,
            region
          )}
          selected={region}
          onSelect={onSelect}
        />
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

function RegionTableContent({
  data,
  columns,
  selected,
  onSelect,
}: {
  data: RegionRow[]
  columns: ReturnType<typeof makeColumns>
  selected: string | null
  onSelect: (region: string | null) => void
}) {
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
                const meta = metaOf(header.column.columnDef.meta)
                const numeric = meta.numeric
                // Only sortable columns get a sort button and aria-sort (the trend column is not).
                const sortable = header.column.getCanSort()
                return (
                  <TableHead
                    key={header.id}
                    aria-sort={
                      !sortable
                        ? undefined
                        : sorted === "asc"
                          ? "ascending"
                          : sorted === "desc"
                            ? "descending"
                            : "none"
                    }
                    className={cn(CELL_PADDING, numeric && "text-right", meta.className)}
                  >
                    {!sortable ? (
                      <span className="font-medium text-muted-foreground">
                        <FlexRender header={header} />
                      </span>
                    ) : (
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
                    )}
                  </TableHead>
                )
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => {
            const isSelected = row.original.region === selected
            return (
            <TableRow
              key={row.id}
              data-state={isSelected ? "selected" : undefined}
              onClick={() => onSelect(isSelected ? null : row.original.region)}
              className="cursor-pointer"
            >
              {row.getAllCells().map((cell) => (
                <TableCell
                  key={cell.id}
                  className={cn(
                    CELL_PADDING,
                    metaOf(cell.column.columnDef.meta).numeric && "text-right tabular-nums",
                    metaOf(cell.column.columnDef.meta).className,
                  )}
                >
                  <FlexRender cell={cell} />
                </TableCell>
              ))}
            </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </CardContent>
  )
}
