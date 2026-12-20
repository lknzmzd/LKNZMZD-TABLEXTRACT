import { useMemo, useState } from 'react'
import { ArrowLeft, Check, RotateCcw, Search } from 'lucide-react'
import { columnLabels, downloadName } from './export'
import { letters, prepare, type Grid, type Options, type Selection } from './grid'

export type Custom = Selection & { filename: string }
export const initial: Custom = { query: '', excluded: new Set<number>(), filename: '' }

export function Customize({
  input,
  options,
  first,
  value,
  title,
  multi,
  apply,
  cancel,
}: {
  input: Grid
  options: Options
  first: boolean
  value: Custom
  title: string
  multi: boolean
  apply: (next: Custom) => void
  cancel: () => void
}) {
  const [query, search] = useState(value.query)
  const [excluded, omit] = useState(value.excluded)
  const [filename, rename] = useState(value.filename)
  const [limit, setLimit] = useState(100)
  const labels = useMemo(() => columnLabels(input, input.headerRows || Number(first)), [input, first])
  const result = useMemo(
    () => prepare(input, options, first, { query, excluded }),
    [input, options, first, query, excluded],
  )
  const rows = result.rows.length - result.headerRows
  const noMatches = !!query.trim() && !rows
  const remaining = input.width - excluded.size
  const next = { query: query.trim(), excluded, filename: filename.trim() }
  function toggle(index: number) {
    const changed = new Set(excluded)
    if (changed.has(index)) changed.delete(index)
    else if (remaining > 1) changed.add(index)
    omit(changed)
  }
  function reset() {
    search('')
    omit(initial.excluded)
    rename('')
  }
  return (
    <>
      <div className="body customize">
        <div className="line">
          <h2>Customize export</h2>
          <button className="link" onClick={reset}>
            <RotateCcw />
            Reset
          </button>
        </div>
        <div>
          <label className="field">
            Filter rows
            <span className="entry">
              <Search />
              <input
                autoFocus
                type="search"
                autoComplete="off"
                maxLength={256}
                aria-label="Filter rows"
                placeholder="Find text in selected columns"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </span>
          </label>
          <p className={noMatches ? 'no-match' : ''} role="status">
            {noMatches
              ? 'No matching rows. Change your search or selected columns.'
              : rows.toLocaleString('en-US') +
                (rows === 1 ? ' data row' : ' data rows') +
                ' · ' +
                remaining.toLocaleString('en-US') +
                (remaining === 1 ? ' column' : ' columns')}
          </p>
        </div>
        <div>
          <div className="line columns-title">
            <h2>
              Columns{' '}
              <span>
                {remaining} of {input.width}
              </span>
            </h2>
            <button className="link" disabled={!excluded.size} onClick={() => omit(initial.excluded)}>
              Select all
            </button>
          </div>
          <div className="column-list" role="group" aria-label="Export columns">
            {labels.slice(0, limit).map((label, i) => (
              <div key={i}>
                <label title={label.slice(0, 300)}>
                  <input
                    type="checkbox"
                    checked={!excluded.has(i)}
                    disabled={remaining === 1 && !excluded.has(i)}
                    aria-label={'Include column ' + letters(i) + ' ' + label.slice(0, 180)}
                    onChange={() => toggle(i)}
                  />
                  <span className="letter">{letters(i)}</span>
                  <span className="column-name">{label.slice(0, 180)}</span>
                </label>
                <button
                  className="link"
                  aria-label={'Keep only column ' + letters(i)}
                  onClick={() => omit(new Set(labels.map((_, j) => j).filter((j) => j !== i)))}
                >
                  Only
                </button>
              </div>
            ))}
            {limit < input.width && (
              <button className="link more" onClick={() => setLimit((n) => n + 100)}>
                Show more columns
              </button>
            )}
          </div>
        </div>
        <div>
          <label className="field">
            File name
            <span className="entry">
              <input
                aria-label="File name"
                autoComplete="off"
                maxLength={100}
                value={filename}
                placeholder={title}
                onChange={(e) => rename(e.target.value)}
              />
              <span className="suffix">.{options.format}</span>
            </span>
          </label>
          <p className="name-example">{downloadName(title, filename, options.format, multi)}</p>
        </div>
        <p>
          Row and column choices apply to this table only. Other Excel worksheets keep their own data.
        </p>
      </div>
      <footer>
        <button className="secondary" onClick={cancel}>
          <ArrowLeft />
          Cancel
        </button>
        <button className="primary" disabled={noMatches} onClick={() => apply(next)}>
          <Check />
          Apply changes
        </button>
      </footer>
    </>
  )
}
