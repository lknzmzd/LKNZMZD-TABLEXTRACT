import type { Options } from './grid'
export type Preset = { name: string; options: Options }
const key = 'tablextract-presets-v1'

export async function loadPresets(): Promise<Preset[]> {
  const values: unknown = __DEMO__
    ? JSON.parse(localStorage.getItem(key) || '[]')
    : (await chrome.storage.local.get(key))[key]
  if (!Array.isArray(values)) return []
  return values
    .filter(
      (p) =>
        typeof p?.name === 'string' &&
        ['xlsx', 'csv', 'json', 'tsv'].includes(p.options?.format) &&
        ['clean', 'skipEmpty', 'headers', 'structured'].every((k) => typeof p.options[k] === 'boolean'),
    )
    .slice(0, 20)
}
export async function savePresets(values: Preset[]) {
  if (__DEMO__) localStorage.setItem(key, JSON.stringify(values))
  else await chrome.storage.local.set({ [key]: values })
}
