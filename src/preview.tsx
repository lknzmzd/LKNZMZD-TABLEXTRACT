import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { type Grid, mergeMap } from './grid'

export function Preview({ grid, wide }: { grid: Grid; wide: boolean }) {
  const map = useMemo(() => mergeMap(grid), [grid])
  const [page, setPage] = useState(0)
  const size = Math.max(1, Math.min(100, Math.floor(6000 / grid.width)))
  const pages = Math.ceil(grid.rows.length / size)
  const start = Math.min(page, pages - 1) * size
  const stop = Math.min(start + size, grid.rows.length)
  if (!grid.rows.length) return <div className="empty">No rows left. Check your cleanup options.</div>
  // If a page starts inside a merge, show its value again on the first visible row.
  const clipped = new Map<number, { height: number; width: number }>()
  if (start > 0)
    for (const m of grid.merges) {
      if (m.row < start && m.row + m.height > start)
        clipped.set(m.column, { height: m.row + m.height - start, width: m.width })
    }
  return (
    <div className="data">
      <div className="scroll" key={start} tabIndex={0} role="region" aria-label="Table preview">
        <table>
          <tbody>
            {grid.rows.slice(start, stop).map((row, idx) => {
              const r = start + idx
              const Cell = r < grid.headerRows ? 'th' : 'td'
              return (
                <tr key={r}>
                  <Cell className="index" aria-hidden="true">
                    {r < grid.headerRows ? '#' : r + 1 - grid.headerRows}
                  </Cell>
                  {row.map((v, c) => {
                    const m = (idx === 0 ? clipped.get(c) : undefined) ?? map.get(r * grid.width + c)
                    if (m === null) return null
                    return (
                      <Cell
                        key={c}
                        rowSpan={m ? Math.min(stop - r, m.height) : 1}
                        colSpan={m?.width ?? 1}
                        title={v.length > 1500 ? v.slice(0, 1500) + '…' : v}
                      >
                        <div>{wide ? v : v.length > 350 ? v.slice(0, 350) + '…' : v}</div>
                      </Cell>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="pagebar">
          Rows {start + 1}–{stop} of {grid.rows.length}
          <button
            className="icon"
            disabled={!start}
            onClick={() => setPage(page - 1)}
            aria-label="Previous rows"
          >
            <ChevronLeft />
          </button>
          <button
            className="icon"
            disabled={stop === grid.rows.length}
            onClick={() => setPage(page + 1)}
            aria-label="Next rows"
          >
            <ChevronRight />
          </button>
        </div>
      )}
    </div>
  )
}
