// Parse a clipboard block without interpreting its contents as HTML.
export function parse(text: string) {
  const clean = text
    .replace(/^\ufeff/, '')
    .replace(/\r\n?/g, '\n')
    .replace(/\n$/, '')
  if (!clean.trim()) throw new Error('Paste a table first.')
  let quoted = false
  let delim = ','
  let semis = 0,
    commas = 0
  for (let i = 0; i < clean.length; i++) {
    if (clean[i] === '"') quoted = !quoted
    if (!quoted && clean[i] === '\t') {
      delim = '\t'
      break
    }
    if (!quoted && clean[i] === ';') semis++
    if (!quoted && clean[i] === ',') commas++
    if (!quoted && clean[i] === '\n') break
  }
  if (delim !== '\t' && semis > commas) delim = ';'
  quoted = false
  const rows: string[][] = []
  let row: string[] = [],
    value = '',
    width = 0
  for (let i = 0; i <= clean.length; i++) {
    const ch = clean[i] ?? '\n'
    if (quoted && ch === '"' && clean[i + 1] === '"') {
      value += '"'
      i++
    } else if (ch === '"' && (quoted || value === '')) quoted = !quoted
    else if (!quoted && (ch === delim || ch === '\n')) {
      row.push(value)
      value = ''
      if (ch === '\n') {
        width = Math.max(width, row.length)
        rows.push(row)
        row = []
        if (width * rows.length > 30000 || width > 500 || rows.length > 10000)
          throw new Error('For this demo, use up to 30,000 cells, 500 columns and 10,000 rows.')
      }
    } else value += ch
  }
  if (quoted) throw new Error('A quoted field has no closing quote.')
  return rows
}
