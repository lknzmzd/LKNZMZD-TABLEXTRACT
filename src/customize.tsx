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
  const [range, setRange] = useState(value.range ?? '')
  const [depth, setDepth] = useState(value.headerCount === undefined ? '' : String(value.headerCount))
  const [unique, setUnique] = useState(!!value.unique)
  const [find, setFind] = useState('')
  const headerCount = depth.trim() === '' ? undefined : /^\d+$/.test(depth.trim()) ? Number(depth) : NaN
  const auto = input.headerRows || Number(first)
  const validDepth =
    headerCount !== undefined &&
    Number.isSafeInteger(headerCount) &&
    headerCount >= 0 &&
    headerCount <= input.rows.length
  const headers = validDepth ? headerCount : auto
  const labels = useMemo(() => columnLabels(input, headers), [input, headers])
  const visible = useMemo(() => {
    const word = find.trim().normalize('NFC').toLowerCase()
    return labels
      .map((label, i) => ({ label, i }))
      .filter(
        ({ label, i }) =>
          !word ||
          label.normalize('NFC').toLowerCase().includes(word) ||
          letters(i).toLowerCase() === word,
      )
  }, [labels, find])
  const result = useMemo(() => {
    try {
      const data = prepare(input, options, first, { query, excluded, range, unique, headerCount })
      return { data, error: '' }
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'Review your selection.' }
    }
  }, [input, options, first, query, excluded, range, unique, headerCount])
  const rows = result.data ? result.data.rows.length - result.data.headerRows : 0
  const noMatches = !!result.error || (!!(query.trim() || range.trim()) && !rows)
  const remaining = input.width - excluded.size
  const next = {
    query: query.trim(),
    excluded,
    filename: filename.trim(),
    range: range.trim(),
    unique,
    headerCount,
  }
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
    setRange('')
    setDepth('')
    setUnique(false)
    setFind('')
    setLimit(100)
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
          <div className="ranges">
            <label className="field">
              Data rows
              <span className="entry">
                <input
                  aria-label="Data rows"
                  value={range}
                  maxLength={512}
                  autoComplete="off"
                  placeholder="All rows or 1-3, 5"
                  onChange={(e) => setRange(e.target.value)}
                />
              </span>
            </label>
            <label className="field">
              Header rows
              <span className="entry">
                <input
                  aria-label="Header rows"
                  value={depth}
                  maxLength={6}
                  autoComplete="off"
                  inputMode="numeric"
                  placeholder={'Auto (' + auto + ')'}
                  onChange={(e) => setDepth(e.target.value)}
                />
              </span>
            </label>
          </div>
          <p>
            {input.rows.length - headers} source {input.rows.length - headers === 1 ? 'row' : 'rows'}.
            Numbering starts after headers, before filtering.
          </p>
          <label className="distinct">
            <input type="checkbox" checked={unique} onChange={(e) => setUnique(e.target.checked)} />
            Remove duplicate rows
          </label>
          <p className={noMatches ? 'no-match' : ''} role="status">
            {noMatches
              ? result.error || 'No matching rows. Change your search or selected columns.'
              : rows.toLocaleString('en-US') +
                (rows === 1 ? ' data row' : ' data rows') +
                ' · ' +
                remaining.toLocaleString('en-US') +
                (remaining === 1 ? ' column' : ' columns') +
                (unique
                  ? ' · ' +
                    (result.data?.duplicatesRemoved ?? 0) +
                    (result.data?.duplicatesRemoved === 1 ? ' duplicate removed' : ' duplicates removed')
                  : '')}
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
          {input.width >= 5 && (
            <span className="entry column-search">
              <Search />
              <input
                aria-label="Find columns"
                type="search"
                autoComplete="off"
                value={find}
                onChange={(e) => {
                  setFind(e.target.value)
                  setLimit(100)
                }}
                placeholder="Find columns by heading or letter"
              />
            </span>
          )}
          <div className="column-list" role="group" aria-label="Export columns">
            {!visible.length && <p className="no-columns">No columns found. Try a different heading.</p>}
            {visible.slice(0, limit).map(({ label, i }) => (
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
            {limit < visible.length && (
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
          Duplicate checks keep the first exact match across selected columns. These choices apply to the
          current table only.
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
