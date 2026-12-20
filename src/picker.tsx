import { useEffect, useState } from 'react'
import { Scan, X } from 'lucide-react'
import type { Candidate } from './read'

export function Picker({
  entries,
  choose,
  cancel,
  host,
}: {
  entries: Candidate[]
  choose: (x: Candidate) => void
  cancel: () => void
  host: HTMLElement
}) {
  const [hover, setHover] = useState<Candidate>()
  const [box, setBox] = useState<DOMRect>()
  useEffect(() => {
    function at(event: MouseEvent) {
      if (event.target === host) return undefined
      for (const node of event.composedPath()) {
        const match = entries.find((x) => x.node === node)
        if (match) return match
      }
    }
    function move(e: MouseEvent) {
      setHover(at(e))
    }
    function click(e: MouseEvent) {
      if (e.target === host) return
      e.preventDefault()
      e.stopImmediatePropagation()
      const chosen = at(e)
      if (chosen) choose(chosen)
      else cancel()
    }
    function down(e: MouseEvent) {
      if (e.target !== host) {
        e.preventDefault()
        e.stopImmediatePropagation()
      }
    }
    function key(e: KeyboardEvent) {
      if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.key)) return
      e.preventDefault()
      e.stopImmediatePropagation()
      if (e.key === 'Enter') {
        if (hover) choose(hover)
        return
      }
      const i = hover ? entries.indexOf(hover) : -1
      const next =
        entries[
          (i < 0 ? 0 : i + (['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : -1) + entries.length) %
            entries.length
        ]
      next.node.scrollIntoView({ block: 'center', inline: 'nearest' })
      setHover(next)
    }
    function position() {
      setBox(hover?.node.getBoundingClientRect())
    }
    position()
    const control = new AbortController()
    const opts = { capture: true, signal: control.signal }
    window.addEventListener('pointermove', move, opts)
    window.addEventListener('pointerdown', down, opts)
    window.addEventListener('mousedown', down, opts)
    window.addEventListener('click', click, opts)
    window.addEventListener('keydown', key, opts)
    window.addEventListener('scroll', position, opts)
    window.addEventListener('resize', position, opts)
    return () => control.abort()
  }, [entries, hover, cancel, choose, host])
  return (
    <>
      {hover && box && (
        <div
          className="outline"
          style={{ left: box.x, top: box.y, width: box.width, height: box.height }}
        />
      )}
      <div className="picker" role="status">
        <Scan size={19} />
        <span>{hover?.name ?? 'Click a table or use the arrow keys and Enter'}</span>
        <button onClick={cancel}>
          Esc <X size={14} />
        </button>
      </div>
    </>
  )
}
