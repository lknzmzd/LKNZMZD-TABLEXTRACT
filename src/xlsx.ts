import { strToU8, zipSync } from 'fflate'
import { a1, letters, mergeMap, LIMIT, MAX_TEXT, type Grid } from './grid'

const ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const doc = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const pkg = 'http://schemas.openxmlformats.org/package/2006/relationships'
const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.'
const xml = (s: string) => strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + s)

function escape(text: string) {
  return text
    .replace(/_x[\da-f]{4}_/gi, (s) => '_x005F_' + s.slice(1))
    .replace(
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,
      (c) => '_x' + c.charCodeAt(0).toString(16).padStart(4, '0') + '_',
    )
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('\r', '&#13;')
}

const styles = xml(`<styleSheet xmlns="${ns}">
 <fonts count="2">
  <font><sz val="11"/><color rgb="FF202736"/><name val="Calibri"/></font>
  <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
 </fonts>
 <fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>
  <fill><patternFill patternType="solid"><fgColor rgb="FF4936B7"/><bgColor indexed="64"/></patternFill></fill>
  <fill><patternFill patternType="solid"><fgColor rgb="FFF3F4FC"/><bgColor indexed="64"/></patternFill></fill>
 </fills>
 <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
 <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
 <cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
 ${[2, 0, 3].map((fill) => `<xf numFmtId="0" fontId="${fill === 2 ? 1 : 0}" fillId="${fill}" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>`).join('')}
 </cellXfs>
 <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`)

// Only plain, short integers in consistently numeric columns become numbers.
// Keep codes, identifiers, localized decimals, dates and formulas as literal text.
function numericColumns(grid: Grid) {
  const numeric = Array<boolean>(grid.width).fill(true)
  for (const [r, row] of grid.rows.entries())
    for (const [c, text] of row.entries()) {
      if (r < grid.headerRows) {
        if (/\b(?:id|sku|code|zip|postcode|phone|isbn|ean|serial|barcode)\b/i.test(text))
          numeric[c] = false
      } else if (text && !/^(?:0|-?[1-9]\d{0,14})$/.test(text)) numeric[c] = false
    }
  return numeric
}

function sheet(grid: Grid) {
  const map = mergeMap(grid),
    nums = numericColumns(grid)
  const widths = Array<number>(grid.width).fill(11)
  const cols = widths.map((_, c) => letters(c))
  const rows = grid.rows
    .map((row, r) => {
      const heading = r < grid.headerRows
      const style = heading ? 1 : 2 + ((r - grid.headerRows) % 2)
      let lines = 1
      const cells = row
        .map((text, c) => {
          const span = map.get(r * grid.width + c)
          const ref = cols[c] + (r + 1)
          if (span === null || !text) return `<c r="${ref}" s="${style}"/>`
          if (text.length > 32767)
            throw new Error('Cell ' + ref + ' exceeds the Excel text limit. Try JSON or TSV.')
          const pieces = text.split(/\r\n|\n|\r/)
          lines = Math.max(lines, pieces.length)
          for (const p of pieces)
            widths[c] = Math.max(
              widths[c],
              Math.min(56, Math.ceil((p.length * 1.12) / (span?.width || 1)) + 4),
            )
          const tag = `<c r="${ref}" s="${style}"`
          if (!heading && nums[c]) return tag + `><v>${text}</v></c>`
          return tag + ` t="inlineStr"><is><t xml:space="preserve">${escape(text)}</t></is></c>`
        })
        .join('')
      const height = lines > 1 ? ` ht="${Math.min(400, lines * 16 + 6)}" customHeight="1"` : ''
      return `<row r="${r + 1}"${height}>${cells}</row>`
    })
    .join('')
  const merged = grid.merges.length
    ? `<mergeCells count="${grid.merges.length}">${grid.merges.map((m) => `<mergeCell ref="${a1(m)}"/>`).join('')}</mergeCells>`
    : ''
  const pane = grid.headerRows
    ? `<pane ySplit="${grid.headerRows}" topLeftCell="A${grid.headerRows + 1}" activePane="bottomLeft" state="frozen"/>`
    : ''
  return xml(`<worksheet xmlns="${ns}">
   <dimension ref="A1:${cols.at(-1)}${grid.rows.length}"/>
   <sheetViews><sheetView workbookViewId="0" showGridLines="0">${pane}</sheetView></sheetViews>
   <sheetFormatPr defaultRowHeight="22"/>
   <cols>${widths.map((width, i) => `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`).join('')}</cols>
   <sheetData>${rows}</sheetData>${merged}
  </worksheet>`)
}

export type Worksheet = { name: string; grid: Grid }
export const SHEET_LIMIT = 25

// Excel's worksheet names are unique without regard to case. Strip forbidden
// characters and shorten without leaving a lone high surrogate at the end.
export function worksheetNames(labels: string[]) {
  const used = new Set<string>()
  const trim = (text: string, n: number) =>
    text
      .slice(0, n)
      .replace(/[\uD800-\uDBFF]$/, '')
      .replace(/['\s]+$/u, '')
  return labels.map((raw, i) => {
    const cleaned = raw
      .normalize('NFC')
      .replace(/[\x00-\x1f\x7f\\/?*:\[\]\ufffe\uffff]/g, ' ')
      .replace(/\s+/gu, ' ')
      .replace(/^['\s]+|['\s]+$/gu, '')
    const base = cleaned || 'Table ' + (i + 1)
    let name = trim(base, 31)
    for (let n = 2; used.has(name.toUpperCase()) || name.toUpperCase() === 'HISTORY'; n++) {
      const suffix = ' (' + n + ')'
      name = trim(base, 31 - suffix.length) + suffix
    }
    used.add(name.toUpperCase())
    return name
  })
}
export function checkSheets(sheets: Worksheet[]) {
  if (!sheets.length || sheets.length > SHEET_LIMIT)
    throw Error('Choose between 1 and ' + SHEET_LIMIT + ' worksheets.')
  let cells = 0,
    chars = 0
  for (const { grid, name } of sheets) {
    if (!grid.rows.length) throw Error('No rows left for “' + name + '”. Review your table options.')
    cells += grid.width * grid.rows.length
    for (const row of grid.rows) for (const text of row) chars += text.length
    if (cells > LIMIT || chars > MAX_TEXT)
      throw Error('This workbook is too large. Export fewer tables at a time.')
  }
}

export function workbook(grid: Grid) {
  return multiWorkbook([{ name: 'TableXtract', grid }])
}

export function multiWorkbook(sheets: Worksheet[]) {
  checkSheets(sheets)
  const names = worksheetNames(sheets.map((s) => s.name))
  const files: Record<string, Uint8Array> = {}
  const overrides: string[] = [],
    references: string[] = [],
    links: string[] = []
  for (const [index, entry] of sheets.entries()) {
    const n = index + 1
    const path = 'worksheets/sheet' + n + '.xml'
    const name = escape(names[index]).replaceAll('"', '&quot;')
    try {
      files['xl/' + path] = sheet(entry.grid)
    } catch (e) {
      throw Error(names[index] + ' — ' + (e instanceof Error ? e.message : 'Cannot create sheet'))
    }
    overrides.push(`<Override PartName="/xl/${path}" ContentType="${type}worksheet+xml"/>`)
    references.push(`<sheet name="${name}" sheetId="${n}" r:id="rId${n}"/>`)
    links.push(`<Relationship Id="rId${n}" Type="${doc}/worksheet" Target="${path}"/>`)
  }
  files['[Content_Types].xml'] =
    xml(`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
    <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
    <Default Extension="xml" ContentType="application/xml"/>
    <Override PartName="/xl/workbook.xml" ContentType="${type}sheet.main+xml"/>
    ${overrides.join('')}
    <Override PartName="/xl/styles.xml" ContentType="${type}styles+xml"/>
  </Types>`)
  files['_rels/.rels'] = xml(
    `<Relationships xmlns="${pkg}"><Relationship Id="rId1" Type="${doc}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  )
  files['xl/workbook.xml'] = xml(
    `<workbook xmlns="${ns}" xmlns:r="${doc}"><sheets>${references.join('')}</sheets></workbook>`,
  )
  files['xl/_rels/workbook.xml.rels'] = xml(`<Relationships xmlns="${pkg}">${links.join('')}
    <Relationship Id="rId${sheets.length + 1}" Type="${doc}/styles" Target="styles.xml"/></Relationships>`)
  files['xl/styles.xml'] = styles
  return new Uint8Array(zipSync(files, { level: 5 }))
}
