import { parse } from '../demo/parse'
import { layout, defaults } from '../src/grid'
import { createFile, downloadName, separated } from '../src/export'
import type { Format } from '../src/grid'

export function read(text: string, header: boolean) {
  if (text.length > 2000000) throw Error('Use up to 2 million characters.')
  return rows(parse(text), header)
}
export function rows(values: string[][], header = true) {
  return layout(
    values.map((r, i) => ({ heading: header && i === 0, cells: r.map((value) => ({ value })) })),
  )
}
export function tsv(grid: ReturnType<typeof layout>) {
  return separated(grid, '\t')
}
export function save(grid: ReturnType<typeof layout>, title: string, format: Format) {
  const blob = createFile(grid, { ...defaults, format })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = downloadName(title, '', format)
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
