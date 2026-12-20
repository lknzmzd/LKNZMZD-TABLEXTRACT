import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Braces,
  Globe,
  ArrowLeft,
  Layers3,
  Bookmark,
  Check,
  ChevronDown,
  ListFilter,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  FileCode2,
  Maximize2,
  Minimize2,
  MousePointer2,
  RefreshCw,
  ShieldCheck,
  Space,
  Table2,
  TableRowsSplit,
  Trash2,
  PanelTop,
  X,
  AlertCircle,
  Plus,
  SlidersHorizontal,
  Sheet,
  RotateCcw,
} from 'lucide-react'
import { defaults, prepare, type Options, type Format } from './grid'
import { scan, readTable, type Candidate } from './read'
import { download, downloadName, createFile, copyTSV, protect } from './export'
import { loadPresets, savePresets, type Preset } from './presets'
import { Preview } from './preview'
import { Customize, initial, type Custom } from './customize'
import { Picker } from './picker'
import { checkSheets, multiWorkbook, worksheetNames, type Worksheet } from './xlsx'

type Extra = Worksheet & { node: HTMLElement; partial: boolean }

const formats = [
  { id: 'xlsx', label: 'Excel', Icon: FileSpreadsheet },
  { id: 'csv', label: 'CSV', Icon: FileText },
  { id: 'json', label: 'JSON', Icon: Braces },
  { id: 'tsv', label: 'TSV', Icon: FileCode2 },
] as const
const errorText = (e: unknown) =>
  e instanceof Error ? e.message : 'Something went wrong. Rescan and try again.'
const count = (n: number, s: string) => n.toLocaleString('en-US') + ' ' + s + (n === 1 ? '' : 's')

export function Panel({
  host,
  root,
  close,
}: {
  host: HTMLElement
  root: ShadowRoot
  close: () => void
}) {
  const [entries, setEntries] = useState(() => scan(host))
  const [extras, setExtras] = useState<Extra[]>([])
  const [sheetsOpen, showSheets] = useState(false)
  const [current, select] = useState<Candidate | undefined>(entries[0])
  const [options, setOptions] = useState<Options>(defaults)
  const [first, setFirst] = useState(false)
  const [picker, setPicker] = useState<Candidate[] | null>(null)
  const [editing, setEditing] = useState(false)
  const [custom, setCustom] = useState<Custom>(initial)
  const customized = !!(
    custom.query ||
    custom.excluded.size ||
    custom.filename ||
    custom.unique ||
    custom.range ||
    custom.headerCount !== undefined
  )
  const editButton = useRef<HTMLButtonElement>(null)
  const finishEdit = (changes?: Custom) => {
    if (changes) {
      setCustom(changes)
      setMessage(undefined)
    }
    setEditing(false)
    requestAnimationFrame(() => editButton.current?.focus())
  }
  const [wide, setWide] = useState(false)
  const [presets, setPresets] = useState<Preset[]>([])
  const [saving, setSaving] = useState(false)
  const [showPresets, setShowPresets] = useState(false)
  const [newName, setNewName] = useState('')
  const [message, setMessage] = useState<{ text: string; bad: boolean }>()
  const [busy, setBusy] = useState(false)
  const [revision, setRevision] = useState(0)
  const ref = useRef<HTMLElement>(null)
  const presetBox = useRef<HTMLDivElement>(null)
  const read = useMemo<Partial<ReturnType<typeof readTable>> & { error?: string }>(() => {
    if (!current) return {}
    try {
      return readTable(current.node)
    } catch (e) {
      return { error: errorText(e) }
    }
  }, [current, revision])
  const grid = useMemo(
    () => read.grid && prepare(read.grid, options, first, custom),
    [read, options, first, custom],
  )
  const dataRows = grid ? grid.rows.length - grid.headerRows : 0
  const guarded = useMemo(() => grid?.rows.some((row) => row.some((v) => protect(v) !== v)), [grid])
  const format = formats.find((x) => x.id === options.format)!
  const notice = (text: string, bad = false) => setMessage({ text, bad })
  const change = (o: Partial<Options>) => {
    setOptions((old) => ({ ...old, ...o }))
    setMessage(undefined)
  }
  const choose = (x: Candidate | undefined) => {
    setFirst(false)
    setExtras([])
    showSheets(false)
    select(x)
    setPicker(null)
    setEditing(false)
    setCustom(initial)
    setMessage(undefined)
    setShowPresets(false)
    setRevision((n) => n + 1)
  }
  const rescan = (pick = false, target?: HTMLElement) => {
    const next = scan(host)
    if (pick && next.length) {
      setPicker(next)
      return
    }
    setEntries(next)
    if (!next.length) setWide(false)
    choose(next.find((c) => c.node === (target || current?.node)) || next[0])
    if (!target) notice(count(next.length, 'table') + ' detected')
  }
  useEffect(() => {
    loadPresets()
      .then(setPresets)
      .catch(() => notice('Saved presets are unavailable here.', true))
  }, [])
  useEffect(() => {
    if (!message) return
    const id = setTimeout(() => setMessage(undefined), message.bad ? 6500 : 3000)
    return () => clearTimeout(id)
  }, [message])
  useEffect(() => {
    if (!picker) ref.current?.focus({ preventScroll: true })
  }, [picker])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || (__DEMO__ && document.querySelector('dialog[open]'))) return
      e.stopImmediatePropagation()
      e.preventDefault()
      if (picker) setPicker(null)
      else if (editing) finishEdit()
      else if (sheetsOpen) showSheets(false)
      else if (showPresets) setShowPresets(false)
      else if (wide) setWide(false)
      else close()
    }
    const outside = (e: Event) => {
      if (!e.composedPath().includes(presetBox.current!)) setShowPresets(false)
    }
    const outsidePage = (e: Event) => {
      if (e.target !== host) setShowPresets(false)
    }
    window.addEventListener('keydown', onKey, true)
    root.addEventListener('pointerdown', outside)
    document.addEventListener('pointerdown', outsidePage)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      root.removeEventListener('pointerdown', outside)
      document.removeEventListener('pointerdown', outsidePage)
    }
  }, [picker, showPresets, wide, sheetsOpen, editing])
  useEffect(() => {
    if (!__DEMO__) return
    const pick = (e: Event) => {
      rescan(false, (e as CustomEvent<HTMLElement>).detail)
      setWide(false)
    }
    document.addEventListener('demo-select', pick)
    return () => document.removeEventListener('demo-select', pick)
  })
  useEffect(() => {
    if (__DEMO__) {
      document.querySelectorAll('.chosen').forEach((el) => el.classList.remove('chosen'))
      current?.node.closest('.sample')?.classList.add('chosen')
      document.body.classList.toggle('picking', !!picker)
    }
    return () => {
      if (__DEMO__) {
        document.body.classList.remove('picking')
        document.querySelectorAll('.chosen').forEach((el) => el.classList.remove('chosen'))
      }
    }
  }, [current, picker])
  async function persist(next: Preset[]) {
    setSaving(true)
    try {
      await savePresets(next)
      setPresets(next)
      setNewName('')
      setShowPresets(false)
      notice(next.length > presets.length ? 'Preset saved' : 'Preset deleted')
    } catch {
      notice('Could not save your presets on this device.', true)
    } finally {
      setSaving(false)
    }
  }
  const sheets = useMemo<Worksheet[]>(
    () =>
      grid && current
        ? [
            { name: current.name, grid },
            ...extras.map((extra) => ({ name: extra.name, grid: prepare(extra.grid, options) })),
          ]
        : [],
    [grid, current, extras, options],
  )
  function toggleSheet(item: Candidate) {
    if (!current || !read.grid || current.node === item.node) return
    setMessage(undefined)
    if (extras.some((other) => other.node === item.node)) {
      setExtras(extras.filter((other) => other.node !== item.node))
      return
    }
    try {
      const data = readTable(item.node)
      const next = [...extras, { ...item, ...data }]
      checkSheets([{ name: current.name, grid: read.grid }, ...next])
      setExtras(next)
    } catch (e) {
      notice(errorText(e), true)
    }
  }
  const multiple = options.format === 'xlsx' && extras.length > 0
  const labels = worksheetNames(sheets.map((s) => s.name))
  const noRows = !!(custom.query || custom.range) && !dataRows
  const disabled = busy || !grid?.rows.length || noRows
  async function run(copy: boolean) {
    if (!grid || !current || disabled) return
    setBusy(true)
    try {
      if (copy) {
        await copyTSV(grid, root)
        notice(guarded ? 'TSV copied with formula protection' : 'TSV copied to clipboard')
      } else {
        const blob = multiple
          ? new Blob([multiWorkbook(sheets)], {
              type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            })
          : createFile(grid, options)
        download(blob, downloadName(current.name, custom.filename, format.id, multiple), root)
        notice(format.label + ' download requested')
      }
    } catch (e) {
      notice(errorText(e), true)
    } finally {
      setBusy(false)
    }
  }

  if (picker)
    return (
      <Picker
        entries={picker}
        choose={(item) => {
          setEntries(picker)
          choose(item)
        }}
        cancel={() => setPicker(null)}
        host={host}
      />
    )
  const toggles = [
    { k: 'headers', name: 'Include headers', Icon: PanelTop },
    { k: 'clean', name: 'Clean whitespace', Icon: Space },
    { k: 'skipEmpty', name: 'Remove empty rows', Icon: TableRowsSplit },
  ] as const
  const hasHeader = !!(custom.headerCount ?? (read.grid?.headerRows || first))
  const firstToggle = custom.headerCount === undefined && !read.grid?.headerRows && !custom.range
  const isFlat = options.format === 'csv' || options.format === 'tsv'
  const structured = options.format === 'json' && options.structured
  return (
    <>
      {wide && <div className="shade" onClick={() => setWide(false)} />}
      <section
        className={'panel' + (wide ? ' wide' : '') + (__DEMO__ ? ' demo' : '')}
        ref={ref}
        role="dialog"
        aria-label="TableXtract"
        tabIndex={-1}
        onKeyDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <header>
          <div className="mark" style={{ backgroundImage: 'url(' + __MARK__ + ')' }} />
          <strong>TableXtract</strong>
          <span className="local" title="Only named presets are saved. Your tables stay on this device.">
            <ShieldCheck />
            Local only
          </span>
          {!__DEMO__ && (
            <button
              type="button"
              className="website"
              title="Open the TableXtract website in a new tab"
              aria-label="Website"
              onClick={async (event) => {
                if (!event.isTrusted) return
                try {
                  if (await chrome.runtime.sendMessage('open-website')) return
                } catch {
                  /* The extension may have been updated since the panel opened. */
                }
                notice('Could not open the website. Refresh this tab and retry.', true)
              }}
            >
              <Globe />
              <span>Website</span>
            </button>
          )}
          <button
            disabled={editing}
            className="icon"
            title="Rescan page"
            aria-label="Rescan page"
            onClick={() => rescan()}
          >
            <RefreshCw />
          </button>
          <button className="icon" title="Close (Esc)" aria-label="Close TableXtract" onClick={close}>
            <X size={19} />
          </button>
        </header>
        {editing && current && read.grid && (
          <Customize
            input={read.grid}
            options={options}
            first={first}
            title={current.name}
            multi={multiple}
            value={custom}
            apply={finishEdit}
            cancel={() => finishEdit()}
          />
        )}
        {sheetsOpen && current && grid && (
          <div className="body sheets">
            <div className="line">
              <h2>Excel worksheets</h2>
              <span className="light">{count(sheets.length, 'sheet')} selected</span>
            </div>
            <p>
              Each selected table gets its own worksheet. Your current table comes first. The same
              cleanup settings apply to all sheets.
            </p>
            <div className="sheet-list">
              {[current, ...entries.filter((item) => item !== current)].map((item, i) => {
                const index = sheets.findIndex((s) => s.name === item.name)
                const sheet = sheets[index]
                const partial = index === 0 ? read.partial : extras[index - 1]?.partial
                return (
                  <label className={sheet ? 'included' : ''} key={i}>
                    <input
                      type="checkbox"
                      checked={!!sheet}
                      disabled={i === 0}
                      onChange={() => toggleSheet(item)}
                      aria-label={'Include ' + item.name}
                    />
                    <div>
                      <b>{item.name}</b>
                      {sheet && (
                        <small>
                          Sheet {index + 1} ·{' '}
                          {count(sheet.grid.rows.length - sheet.grid.headerRows, 'row')} ·{' '}
                          {count(sheet.grid.width, 'column')}
                          {labels[index] !== item.name ? ' · ' + labels[index] : ''}
                        </small>
                      )}
                      {partial && <small className="warn">Only loaded data is included.</small>}
                    </div>
                  </label>
                )
              })}
            </div>
            <p>Changing the source or rescanning clears the additional worksheets.</p>
          </div>
        )}
        <div className="body" hidden={sheetsOpen || editing}>
          {!wide && (
            <div className="source">
              <div className="line">
                <h2>Source table</h2>
                <span className="light">{count(entries.length, 'table')} detected</span>
              </div>
              <div className="controls">
                <label className="select">
                  <Table2 />
                  <select
                    aria-label="Source table"
                    disabled={!entries.length}
                    value={entries.indexOf(current!)}
                    onChange={(e) => choose(entries[Number(e.target.value)])}
                  >
                    {!entries.length && <option>No table found</option>}
                    {entries.map((entry, i) => (
                      <option key={i} value={i}>
                        {entry.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown />
                </label>
                <button
                  className="pick secondary"
                  onClick={() => rescan(true)}
                  disabled={!entries.length}
                >
                  <MousePointer2 />
                  Pick on page
                </button>
              </div>
            </div>
          )}
          {read.error || !current ? (
            <div className="missing">
              <Sheet size={34} />
              <h2>{current ? 'Table unavailable' : 'No visible tables'}</h2>
              <p>
                {read.error ||
                  'Load a table or grid on this page, then rescan. Images, PDFs and tables inside frames are outside the scan.'}
              </p>
              <button className="secondary" onClick={() => rescan()}>
                <RefreshCw />
                Rescan page
              </button>
            </div>
          ) : (
            grid && (
              <>
                <div className="preview">
                  <div className="line">
                    <h2>{wide ? current.name : 'Preview'}</h2>
                    <span className="light">
                      {count(dataRows, 'row')} · {count(grid.width, 'column')}
                    </span>
                    {!wide && (
                      <button
                        className={'link edit-selection' + (customized ? ' active' : '')}
                        ref={editButton}
                        aria-label="Customize export"
                        title="Choose rows, headers, columns and file name"
                        onClick={() => {
                          setShowPresets(false)
                          setMessage(undefined)
                          setEditing(true)
                        }}
                      >
                        <ListFilter />
                        <span>Customize</span>
                      </button>
                    )}
                    <button
                      className="icon"
                      aria-label={wide ? 'Shrink preview' : 'Expand preview'}
                      title={wide ? 'Shrink preview' : 'Expand preview'}
                      onClick={() => setWide(!wide)}
                    >
                      {wide ? <Minimize2 /> : <Maximize2 />}
                    </button>
                  </div>
                  {customized && !wide && (
                    <div className="active-summary">
                      <span>
                        {[
                          custom.range && 'Rows ' + custom.range,
                          custom.unique && count(grid.duplicatesRemoved ?? 0, 'duplicate') + ' removed',
                          custom.headerCount !== undefined && count(custom.headerCount, 'header row'),
                          custom.query && 'Contains “' + custom.query + '”',
                          custom.excluded.size ? count(custom.excluded.size, 'column') + ' hidden' : '',
                          custom.filename &&
                            downloadName(current.name, custom.filename, options.format, multiple),
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                      <button
                        className="link"
                        onClick={() => {
                          setCustom(initial)
                          setMessage(undefined)
                        }}
                      >
                        Reset
                      </button>
                    </div>
                  )}
                  {noRows ? (
                    <div className="empty" role="status">
                      No rows match. Adjust your filters or reset the selection.
                    </div>
                  ) : (
                    <Preview
                      grid={grid}
                      wide={wide}
                      key={JSON.stringify([
                        revision,
                        options.clean,
                        options.skipEmpty,
                        options.headers,
                        first,
                        custom.query,
                        custom.range,
                        custom.unique,
                        custom.headerCount,
                        [...custom.excluded],
                      ])}
                    />
                  )}
                  {read.partial && (
                    <div className="warn">
                      <AlertCircle />
                      This grid may be incomplete. Only loaded rows and columns are available.
                    </div>
                  )}
                </div>
                {!wide && (
                  <>
                    <div className="options">
                      <div className="line">
                        <h2>Table options</h2>
                        <div ref={presetBox} className="preset-box">
                          <button
                            className="link"
                            aria-expanded={showPresets}
                            onClick={() => setShowPresets(!showPresets)}
                          >
                            <Bookmark />
                            Presets
                            <ChevronDown />
                          </button>
                          {showPresets && (
                            <div className="presets">
                              <h2>Saved presets</h2>
                              <p>Save format and cleanup settings locally.</p>
                              <div className="preset-list">
                                <button
                                  className="reset"
                                  onClick={() => {
                                    setOptions(defaults)
                                    setShowPresets(false)
                                    if (!custom.range) setFirst(false)
                                    notice('Default settings restored')
                                  }}
                                >
                                  <RotateCcw />
                                  Defaults
                                </button>
                                {presets.map((p, i) => (
                                  <div key={i}>
                                    <button
                                      className="apply"
                                      onClick={() => {
                                        setOptions(p.options)
                                        setShowPresets(false)
                                        notice('Preset applied')
                                      }}
                                    >
                                      <SlidersHorizontal />
                                      <span>{p.name}</span>
                                    </button>
                                    <button
                                      aria-label={'Delete ' + p.name}
                                      className="icon"
                                      disabled={saving}
                                      onClick={() => persist(presets.filter((_, k) => k !== i))}
                                    >
                                      <Trash2 />
                                    </button>
                                  </div>
                                ))}
                              </div>
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault()
                                  if (
                                    !saving &&
                                    newName.trim() &&
                                    presets.length < 20 &&
                                    !presets.some((p) => p.name === newName.trim())
                                  )
                                    persist([...presets, { name: newName.trim(), options }])
                                }}
                              >
                                <input
                                  maxLength={40}
                                  aria-label="Preset name"
                                  placeholder="Preset name"
                                  value={newName}
                                  onChange={(e) => setNewName(e.target.value)}
                                />
                                <button
                                  className="primary"
                                  disabled={
                                    saving ||
                                    !newName.trim() ||
                                    presets.length >= 20 ||
                                    presets.some((p) => p.name === newName.trim())
                                  }
                                >
                                  <Plus />
                                  Save
                                </button>
                              </form>
                              {presets.some((p) => p.name === newName.trim()) && (
                                <p>Choose another name.</p>
                              )}
                              {presets.length >= 20 && <p>Delete a preset to make room.</p>}
                            </div>
                          )}
                        </div>
                      </div>
                      {toggles.map(({ k, name, Icon }) => (
                        <button
                          key={k}
                          className="option"
                          role="switch"
                          disabled={k === 'headers' && !hasHeader && !firstToggle}
                          title={
                            k === 'headers' && !hasHeader && !firstToggle
                              ? 'Set header rows in Customize'
                              : undefined
                          }
                          aria-checked={k === 'headers' && !hasHeader ? false : options[k]}
                          onClick={() => {
                            if (k === 'headers' && firstToggle) {
                              setFirst(!first)
                              change({ headers: true })
                            } else change({ [k]: !options[k] })
                          }}
                        >
                          <Icon />
                          {k === 'headers' && firstToggle ? 'Use first row as header' : name}
                          <span className="switch" />
                        </button>
                      ))}
                    </div>
                    <div className="exports">
                      <div className="line">
                        <h2>Export format</h2>
                        {format.id === 'xlsx' && entries.length > 1 && (
                          <button
                            className="link"
                            aria-label="Choose worksheets"
                            onClick={() => {
                              setShowPresets(false)
                              showSheets(true)
                            }}
                          >
                            <Layers3 />
                            {multiple ? count(sheets.length, 'sheet') : 'Add worksheets'}
                            <ChevronDown />
                          </button>
                        )}
                      </div>
                      <div className="formats" role="group" aria-label="Export format">
                        {formats.map(({ id, label, Icon }) => (
                          <button
                            key={id}
                            className={id}
                            aria-pressed={id === format.id}
                            onClick={() => change({ format: id as Format })}
                          >
                            <Icon />
                            {label}
                          </button>
                        ))}
                      </div>
                      {format.id === 'csv' && (
                        <div className="json-layout">
                          <span>CSV delimiter</span>
                          <select
                            aria-label="CSV delimiter"
                            value={options.csvSeparator ?? ','}
                            onChange={(e) =>
                              change({ csvSeparator: e.target.value === ';' ? ';' : ',' })
                            }
                          >
                            <option value=",">Comma (,)</option>
                            <option value=";">Semicolon ( ; )</option>
                          </select>
                        </div>
                      )}
                      {format.id === 'json' && (
                        <div className="json-layout">
                          <span>JSON layout</span>
                          <select
                            aria-label="JSON layout"
                            value={structured ? 'grid' : 'rows'}
                            onChange={(e) => change({ structured: e.target.value === 'grid' })}
                          >
                            <option value="rows">{grid.headerRows ? 'Records' : 'Row arrays'}</option>
                            <option value="grid">Grid + merge ranges</option>
                          </select>
                        </div>
                      )}
                      {grid.merges.length > 0 && (
                        <div className="hint">
                          {format.id === 'xlsx'
                            ? 'Excel keeps merged cells.'
                            : structured
                              ? 'Grid includes the original merge ranges.'
                              : 'Merged values repeat across covered cells.'}
                        </div>
                      )}
                      {isFlat && guarded && (
                        <div className="hint">Apostrophes protect formula-like values.</div>
                      )}
                    </div>
                  </>
                )}
              </>
            )
          )}
        </div>
        {!editing && grid && (
          <footer>
            {sheetsOpen ? (
              <button className="secondary" onClick={() => showSheets(false)}>
                <ArrowLeft />
                Preview
              </button>
            ) : (
              <button className="secondary" onClick={() => run(true)} disabled={disabled}>
                <Copy />
                Copy TSV
              </button>
            )}
            <button className="primary" onClick={() => run(false)} disabled={disabled}>
              <Download />
              {busy
                ? 'Preparing…'
                : multiple
                  ? 'Download ' + count(sheets.length, 'sheet')
                  : 'Download ' + format.label}
            </button>
          </footer>
        )}
        {message && (
          <div className={'toast' + (message.bad ? ' error' : '')} role="status">
            {message.bad ? <AlertCircle /> : <Check />}
            {message.text}
          </div>
        )}
      </section>
    </>
  )
}
