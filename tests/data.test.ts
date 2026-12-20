import { describe, expect, it } from 'vitest'
import { layout, prepare, defaults, a1, letters, type SourceRow } from '../src/grid'
import { createFile, downloadName, jsonText, protect, separated, safeName } from '../src/export'
import { strFromU8, unzipSync } from 'fflate'
import { parse } from '../demo/parse'

const fixture: SourceRow[] = [
  {
    heading: true,
    cells: [
      { value: 'ID', down: 2 },
      { value: 'Quantity', across: 2 },
    ],
  },
  { heading: true, cells: [{ value: 'In' }, { value: 'Out' }] },
  { heading: false, cells: [{ value: '001', down: 2 }, { value: '10' }, { value: '12' }] },
  { heading: false, cells: [{ value: '7' }, { value: '22' }] },
]
const g = layout(fixture)
const simple = (...values: string[][]) =>
  layout(values.map((row, i) => ({ heading: i === 0, cells: row.map((value) => ({ value })) })))
describe('grid', () => {
  it('handles two header rows, colspan, rowspan and covered cells', () => {
    expect(g.width).toBe(3)
    expect(g.headerRows).toBe(2)
    expect(g.rows[3]).toEqual(['001', '7', '22'])
    expect(g.merges.map(a1)).toEqual(['A1:A2', 'B1:C1', 'A3:A4'])
  })
  it('omits headers and shifts remaining merges', () => {
    const out = prepare(g, { ...defaults, headers: false })
    expect(out.merges.map(a1)).toEqual(['A1:A2'])
    expect(out.rows).toHaveLength(2)
    expect(JSON.parse(jsonText(out, false))).toEqual(out.rows)
  })
  it('keeps internal empty positions, missing columns and leading zeros', () => {
    const out = layout([
      { heading: false, cells: [{ value: 'x', column: 2 }] },
      { heading: false, cells: [{ value: '003' }] },
    ])
    expect(out.rows).toEqual([
      ['', '', 'x'],
      ['003', '', ''],
    ])
  })
  it('removes only requested whitespace and empty rows', () => {
    const raw = simple(['Header'], ['  '], ['A\n   B'])
    expect(prepare(raw, defaults)).toEqual(raw)
    expect(prepare(raw, { ...defaults, clean: true, skipEmpty: true }).rows).toEqual([
      ['Header'],
      ['A B'],
    ])
  })
  it('rejects overlaps and impossible spans', () => {
    expect(() => layout([{ heading: false, cells: [{ value: 'x', across: 999999999 }] }])).toThrow(
      'too large',
    )
    expect(() =>
      layout([
        { heading: false, cells: [{ value: 'a' }, { value: 'b', down: 2 }] },
        { heading: false, cells: [{ value: 'c', across: 2 }] },
      ]),
    ).toThrow('overlapping')
  })
  it('maps column addresses', () =>
    expect([0, 25, 26, 51, 52, 702, 16383].map(letters)).toEqual([
      'A',
      'Z',
      'AA',
      'AZ',
      'BA',
      'AAA',
      'XFD',
    ]))
})
describe('formats', () => {
  it('records have unique names even with duplicate or blank labels', () => {
    const data = simple(['Foo', 'Foo', 'Foo (2)', '', '__proto__'], ['1', '2', '3', '4', '5'])
    const row = JSON.parse(jsonText(data, false))[0]
    expect(Object.values(row)).toEqual(['1', '2', '3', '4', '5'])
    expect(row['Column 4']).toBe('4')
    expect(row.__proto__).toBe('5')
    expect(JSON.parse(jsonText(g, false))[0]).toEqual({
      ID: '001',
      'Quantity / In': '10',
      'Quantity / Out': '12',
    })
  })
  it('structured JSON encodes merge ranges with null under covered cells', () => {
    const body = JSON.parse(jsonText(g, true))
    expect(body.rows[1]).toEqual([null, 'In', 'Out'])
    expect(body.rows[3]).toEqual([null, '7', '22'])
    expect(body.merges).toContain('B1:C1')
  })
  it('preserves quotes, embedded line breaks, accents and delimiters', () => {
    const data = simple(['A', 'B'], ['Şəki, Bakı', '"abc"\ndef'], ['', '\t'])
    expect(separated(data, ',')).toBe('A,B\r\n"Şəki, Bakı","""abc""\ndef"\r\n,"\t"')
    expect(parse(separated(data, ','))).toEqual(data.rows)
    expect(parse(separated(data, '\t'))).toEqual(data.rows)
  })
  it('escapes spreadsheet formula prefixes on flat exports only', () => {
    for (const s of ['=1+1', '+1+2', '@A', ' -x', '\t=9', '＠SUM']) expect(protect(s)).toBe("'" + s)
    expect(protect('-3.2')).toBe('-3.2')
    expect(JSON.parse(jsonText(simple(['A'], ['=1+1']), false))[0].A).toBe('=1+1')
  })
  it('avoids unsafe path components and reserved names', () => {
    expect(safeName('../../File: a / b')).toBe('File-a-b')
    expect(safeName('CON')).toBe('table-CON')
    expect(safeName(' ')).toBe('table')
  })
  it('creates a zipped XLSX with safe text, numeric cells, frozen rows and real merges', async () => {
    const data = await createFile(g, defaults).arrayBuffer()
    const files = unzipSync(new Uint8Array(data))
    const sheet = strFromU8(files['xl/worksheets/sheet1.xml'])
    expect(sheet).toContain('mergeCell ref="B1:C1"')
    expect(sheet).toContain('>001</t>')
    expect(sheet).toContain('<v>10</v>')
    expect(sheet).toContain('topLeftCell="A3"')
    const special = simple(['ID', 'Literal'], ['000000200000001234', '=1+1 & <tag>'])
    const bytes = await createFile(special, defaults).arrayBuffer()
    const xml = strFromU8(unzipSync(new Uint8Array(bytes))['xl/worksheets/sheet1.xml'])
    expect(xml).not.toContain('<f>')
    expect(xml).toContain('=1+1 &amp; &lt;tag&gt;')
    expect(xml).toContain('000000200000001234')
  })
  it('rejects overlong Excel text without truncating JSON', () => {
    const data = simple(['A'], ['a'.repeat(32768)])
    expect(() => createFile(data, defaults)).toThrow('A2')
    expect(JSON.parse(jsonText(data, false))[0].A).toHaveLength(32768)
  })
  it('supports quoted paste and reports malformed input', () => {
    expect(parse('\ufeffa,b\n"test,one",x\n')).toEqual([
      ['a', 'b'],
      ['test,one', 'x'],
    ])
    expect(() => parse('a,b\n"a,b')).toThrow('closing quote')
  })
})

import { multiWorkbook, worksheetNames } from '../src/xlsx'

describe('Multi-sheet workbooks and regional CSV', () => {
  it('creates valid distinct sheet names after filtering, truncating, and comparing case', () => {
    const names = worksheetNames([
      'Name',
      'name',
      'Name (2)',
      "'A/B:*?[C]'",
      'History',
      '  ',
      'a'.repeat(30) + '🍏',
      'a'.repeat(36),
    ])
    expect(names.slice(0, 6)).toEqual([
      'Name',
      'name (2)',
      'Name (2) (2)',
      'A B C',
      'History (2)',
      'Table 6',
    ])
    expect(names.every((n) => n.length <= 31 && !/[\uD800-\uDFFF]/u.test(n))).toBe(true)
    expect(new Set(names.map((s) => s.toUpperCase())).size).toBe(names.length)
  })
  it('uses worksheet relationships for every table with escaped titles and each set of merges', () => {
    const files = unzipSync(
      multiWorkbook([
        { name: 'A "B" & <Q>', grid: simple(['ID'], ['012']) },
        { name: 'Second', grid: g },
      ]),
    )
    const index = strFromU8(files['xl/workbook.xml'])
    expect(index).toContain('A &quot;B&quot; &amp; &lt;Q&gt;')
    expect(index).toContain('sheetId="2" r:id="rId2"')
    expect(strFromU8(files['xl/_rels/workbook.xml.rels'])).toContain('Target="worksheets/sheet2.xml"')
    expect(strFromU8(files['xl/worksheets/sheet2.xml'])).toContain('A3:A4')
    expect(strFromU8(files['xl/worksheets/sheet1.xml'])).not.toContain('mergeCells')
  })
  it('stops the entire workbook on empty worksheets or excessive totals', () => {
    expect(() =>
      multiWorkbook([
        { name: 'Empty', grid: prepare(simple(['Header']), { ...defaults, headers: false }) },
      ]),
    ).toThrow('Empty')
    expect(() => multiWorkbook(Array.from({ length: 26 }, () => ({ grid: g, name: 'X' })))).toThrow('25')
    const grid = { ...g, width: 16384 }
    expect(() => multiWorkbook(Array.from({ length: 4 }, () => ({ grid, name: 'Y' })))).toThrow(
      'too large',
    )
  })
  it('round-trips decimal commas, semicolons and embedded newlines', async () => {
    const data = simple(['ID', 'Amount', 'Label'], ['0001', '12,40', 'Bakı; Zürich\n"Ü"'])
    const text = await createFile(data, { ...defaults, format: 'csv', csvSeparator: ';' }).text()
    expect(text).toContain('0001;12,40;"Bakı; Zürich')
    expect(parse(text)).toEqual(data.rows)
    expect(parse('ID,"notes;with;many;semicolons"\n3,ok')).toEqual([
      ['ID', 'notes;with;many;semicolons'],
      ['3', 'ok'],
    ])
  })
  it('distinguishes an ARIA gap from a cell covered by a preceding row span', () => {
    const gaps: number[] = []
    layout(
      [
        { heading: true, cells: [{ value: 'Code', down: 2 }, { value: 'Title' }] },
        { heading: false, cells: [{ value: 'A', column: 1 }] },
      ],
      () => gaps.push(1),
    )
    expect(gaps).toHaveLength(0)
    layout([{ heading: true, cells: [{ value: 'Title', column: 3 }] }], () => gaps.push(1))
    expect(gaps).toHaveLength(1)
  })
})

describe('custom export selection', () => {
  const view = (query: string, ...columns: number[]) => ({ query, excluded: new Set(columns) })
  it('remaps surviving merges and preserves anchors when filtering rows and columns', () => {
    const selected = prepare(g, defaults, false, view('22', 1))
    expect(selected.rows).toEqual([
      ['ID', 'Quantity'],
      ['ID', 'Out'],
      ['001', '22'],
    ])
    expect(selected.merges.map(a1)).toEqual(['A1:A2'])
    expect(JSON.parse(jsonText(selected, false))).toEqual([{ ID: '001', 'Quantity / Out': '22' }])
    expect(g.width).toBe(3)
    expect(g.merges.map(a1)).toEqual(['A1:A2', 'B1:C1', 'A3:A4'])
  })
  it('preserves a covered coordinate as the new anchor of a shortened group', () => {
    const source = layout([
      { heading: true, cells: [{ value: 'Section', across: 3 }, { value: 'Code' }] },
      { heading: false, cells: [{ value: 'Zone A', down: 3, across: 3 }, { value: '2' }] },
      { heading: false, cells: [{ value: '5' }] },
      { heading: false, cells: [{ value: '9' }] },
    ])
    const output = prepare(source, defaults, false, view('', 0))
    expect(output.merges.map(a1)).toEqual(['A1:B1', 'A2:B4'])
    expect(JSON.parse(jsonText(output, true)).rows[1]).toEqual(['Zone A', null, '2'])
  })
  it('searches only retained data columns with Unicode normalization and literal text', () => {
    const source = simple(['Capital', 'Code'], ['Zürich', '[3]'], ['Berlin', 'ZH'])
    expect(prepare(source, defaults, false, view(' ZU\u0308RICH ')).rows).toHaveLength(2)
    expect(prepare(source, defaults, false, view('[3]', 1)).rows).toEqual([['Capital']])
    expect(prepare(source, defaults, false, view('[3]')).rows[1]).toEqual(['Zürich', '[3]'])
    expect(prepare(source, defaults, false, view('Code')).rows).toHaveLength(1)
    expect(() => prepare(source, defaults, false, view('', 0, 1))).toThrow('at least one column')
  })
  it('applies cleanup after selecting columns and respects manual and hidden headings', () => {
    const source = layout(
      [
        ['Code', 'Detail'],
        ['001', ' '],
        ['002', 'Blue   sky'],
      ].map((values) => ({ heading: false, cells: values.map((value) => ({ value })) })),
    )
    const opts = { ...defaults, clean: true, skipEmpty: true, headers: false }
    expect(prepare(source, opts, true, view('', 0)).rows).toEqual([['Blue sky']])
    expect(prepare(source, opts, true, view('blue sky')).rows).toEqual([['002', 'Blue sky']])
  })
  it('uses the selected extension and protects reserved names and path separators', () => {
    expect(downloadName('Orders', ' A/B.csv ', 'xlsx')).toEqual('A-B.xlsx')
    expect(downloadName('Orders', 'CON', 'tsv')).toEqual('table-CON.tsv')
    expect(downloadName('Orders', '  ', 'xlsx', true)).toEqual('Orders-workbook.xlsx')
    expect(downloadName('Orders', 'Product list', 'xlsx', true)).toEqual('Product-list.xlsx')
  })
})

describe('Row ranges, header depth and duplicates', () => {
  const base = { query: '', excluded: new Set<number>() }
  const source = simple(
    ['ID', 'Name'],
    ['1', 'Blue'],
    ['2', 'Red'],
    ['3', 'Blue'],
    ['4', 'Green'],
    ['5', 'Blue'],
  )
  it('unions overlapping and repeated ranges, keeping original order and source indices', () => {
    const chosen = prepare(source, defaults, false, { ...base, range: ' 5, 1-2, 2–3, 5 ' })
    expect(chosen.rows.map((row) => row[0])).toEqual(['ID', '1', '2', '3', '5'])
    expect(chosen.sourceNumbers).toEqual([1, 2, 3, 5])
  })
  it('checks bounds, syntax and reversed ranges before applying', () => {
    for (const range of [
      '0',
      '5,',
      '1.2',
      '2-1',
      '1-6',
      '0-2',
      '-1',
      '1-',
      '1e3',
      '1--3',
      '1-4000000000000',
    ]) {
      expect(() => prepare(source, defaults, false, { ...base, range })).toThrow()
    }
    for (const headerCount of [-1, 8, 2.1, NaN])
      expect(() => prepare(source, defaults, false, { ...base, headerCount })).toThrow()
  })
  it('interprets data row numbers before omitted headers and text search', () => {
    const out = prepare(source, { ...defaults, headers: false }, false, {
      ...base,
      query: 'blue',
      range: '2-4',
    })
    expect(out.rows).toEqual([['3', 'Blue']])
    expect(out.headerRows).toBe(0)
    expect(out.sourceNumbers).toEqual([3])
  })
  it('drops exact duplicate rows after column selection and never drops headings', () => {
    const out = prepare(source, defaults, false, { ...base, unique: true, excluded: new Set([0]) })
    expect(out.rows).toEqual([['Name'], ['Blue'], ['Red'], ['Green']])
    expect(out.duplicatesRemoved).toBe(2)
    expect(out.sourceNumbers).toEqual([1, 2, 4])
    expect(prepare(source, defaults, false, { ...base, unique: true }).duplicatesRemoved).toBe(0)
    expect(source.rows).toHaveLength(6)
  })
  it('uses the cleaned row, respects case and avoids tab-separated key collisions', () => {
    const data = simple(
      ['A', 'B'],
      ['a\tb', 'c'],
      ['a', 'b\tc'],
      ['AB', 'c'],
      ['ab', 'c'],
      ['  AB  ', 'c'],
    )
    expect(prepare(data, defaults, false, { ...base, unique: true }).duplicatesRemoved).toBe(0)
    expect(
      prepare(data, { ...defaults, clean: true }, false, { ...base, unique: true }).duplicatesRemoved,
    ).toBe(1)
  })
  it('keeps new merge anchors when original rows and columns are removed', () => {
    const merged = layout([
      { heading: true, cells: [{ value: 'Section', across: 2 }, { value: 'Item' }] },
      { heading: false, cells: [{ value: 'A', down: 4, across: 2 }, { value: 'a' }] },
      { heading: false, cells: [{ value: 'b' }] },
      { heading: false, cells: [{ value: 'b' }] },
      { heading: false, cells: [{ value: 'c' }] },
    ])
    const out = prepare(merged, defaults, false, {
      ...base,
      range: '2-4',
      unique: true,
      excluded: new Set([0]),
    })
    expect(out.merges.map(a1)).toEqual(['A2:A3'])
    expect(JSON.parse(jsonText(out, true)).rows).toEqual([
      ['Section', 'Item'],
      ['A', 'b'],
      [null, 'c'],
    ])
    expect(out.sourceNumbers).toEqual([2, 4])
  })
  it('supports zero or multiple custom header rows in JSON and Excel', async () => {
    const unmarked = { ...g, headerRows: 0 }
    const two = prepare(unmarked, defaults, false, { ...base, headerCount: 2, range: '2' })
    expect(JSON.parse(jsonText(two, false))).toEqual([
      { ID: '001', 'Quantity / In': '7', 'Quantity / Out': '22' },
    ])
    expect(two.merges.map(a1)).toEqual(['A1:A2', 'B1:C1'])
    const book = unzipSync(new Uint8Array(await createFile(two, defaults).arrayBuffer()))
    expect(strFromU8(book['xl/worksheets/sheet1.xml'])).toContain('topLeftCell="A3"')
    const zero = prepare(source, defaults, false, { ...base, headerCount: 0, range: '1' })
    expect(JSON.parse(jsonText(zero, false))).toEqual([['ID', 'Name']])
  })
})
