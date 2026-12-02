import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { BookOpen } from 'lucide-react'
import { insertAtWiki, searchNotes, wikiQueryAt, type NoteEntry } from '@shared/notes'
import { resolveWikiTarget } from '@shared/markdown'
import { useNotes } from '../../lib/notes'

type Field = HTMLInputElement | HTMLTextAreaElement

/**
 * Typing `[[` in a text field suggests Obsidian notes. ↑/↓ choose, ↵ or Tab take one, Esc closes.
 * `insert: 'wiki'` writes `[[Name]]` (quick add turns it into a link on save, notes keep it),
 * `'plain'` writes just the name (titles). `onPick` receives the note, e.g. to link it right away.
 */
export function useWikiSuggest<T extends Field>({
  value,
  onChange,
  insert,
  onPick
}: {
  value: string
  onChange: (value: string) => void
  insert: 'wiki' | 'plain'
  onPick?: (note: NoteEntry) => void
}): { ref: (el: T | null) => void; popup: React.ReactNode } {
  const entries = useNotes((s) => s.entries)
  const [el, setEl] = useState<T | null>(null)
  const [q, setQ] = useState<{ start: number; query: string } | null>(null)
  const [idx, setIdx] = useState(0)
  const enabled = entries.length > 0

  const results = useMemo(() => (q ? searchNotes(entries, q.query, { limit: 8 }) : []), [entries, q])
  const open = enabled && !!q && results.length > 0
  const safeIdx = Math.min(idx, Math.max(0, results.length - 1))

  // Esc hides the list for this "[[" until the caret leaves it
  const dismissed = useRef<number | null>(null)

  const refresh = useCallback(() => {
    if (!el || document.activeElement !== el) return setQ(null)
    const caret = el.selectionStart ?? el.value.length
    let next = wikiQueryAt(el.value, caret)
    if (next?.start !== dismissed.current) dismissed.current = null
    else next = null
    setQ((prev) => (prev?.start === next?.start && prev?.query === next?.query ? prev : next))
  }, [el])

  // keep the latest values for the native listeners without re-registering them
  const live = useRef({ open, results, safeIdx, q, value, insert, onChange, onPick })
  live.current = { open, results, safeIdx, q, value, insert, onChange, onPick }

  const pick = useCallback(
    (note: NoteEntry) => {
      const { q: cur, value: v, insert: mode, onChange: change, onPick: picked } = live.current
      if (!el || !cur) return
      const caret = el.selectionStart ?? v.length
      const text = mode === 'wiki' ? `[[${note.title}]]` : note.title
      const next = insertAtWiki(v, cur.start, caret, text)
      change(next.value)
      picked?.(note)
      setQ(null)
      requestAnimationFrame(() => {
        el.focus()
        el.setSelectionRange(next.caret, next.caret)
      })
    },
    [el]
  )

  useEffect(() => {
    if (!el || !enabled) return
    const onKey = (e: Event): void => {
      const k = e as KeyboardEvent
      const s = live.current
      if (!s.open) return
      let handled = true
      if (k.key === 'ArrowDown') setIdx((s.safeIdx + 1) % s.results.length)
      else if (k.key === 'ArrowUp') setIdx((s.safeIdx - 1 + s.results.length) % s.results.length)
      else if (k.key === 'Enter' || k.key === 'Tab') pick(s.results[s.safeIdx])
      else if (k.key === 'Escape') {
        dismissed.current = s.q?.start ?? null
        setQ(null)
      }
      else handled = false
      if (handled) {
        // the field's own Enter (save), Tab or Escape (close the dialog) must not run as well
        k.preventDefault()
        k.stopPropagation()
      }
    }
    const onBlur = (): void => setQ(null)
    // no 'input' listener: a re-render before React's own onChange would reset a controlled field;
    // value changes are picked up by the effect below once React has committed them
    const events = ['click', 'keyup', 'focus'] as const
    el.addEventListener('keydown', onKey)
    el.addEventListener('blur', onBlur)
    for (const ev of events) el.addEventListener(ev, refresh)
    return () => {
      el.removeEventListener('keydown', onKey)
      el.removeEventListener('blur', onBlur)
      for (const ev of events) el.removeEventListener(ev, refresh)
    }
  }, [el, enabled, pick, refresh])

  useEffect(() => refresh(), [value, refresh])
  useEffect(() => setIdx(0), [q?.start, q?.query])

  const popup = open && el ? <SuggestList anchor={el} results={results} idx={safeIdx} onHover={setIdx} onPick={pick} /> : null
  return { ref: setEl, popup }
}

function SuggestList({
  anchor,
  results,
  idx,
  onHover,
  onPick
}: {
  anchor: Field
  results: NoteEntry[]
  idx: number
  onHover: (i: number) => void
  onPick: (n: NoteEntry) => void
}): React.JSX.Element {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number; width: number } | null>(null)
  const multiVault = useMemo(() => new Set(results.map((r) => r.vault)).size > 1, [results])

  useLayoutEffect(() => {
    const r = anchor.getBoundingClientRect()
    const h = ref.current?.offsetHeight ?? 0
    const width = Math.max(280, Math.min(380, r.width))
    const left = Math.min(window.innerWidth - width - 8, Math.max(8, r.left))
    let top = r.bottom + 4
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 4)
    setPos({ left, top, width })
  }, [anchor, results.length])

  return createPortal(
    <div
      ref={ref}
      className="popover wiki-suggest"
      role="listbox"
      aria-label="Obsidian-Notizen"
      style={pos ? { left: pos.left, top: pos.top, width: pos.width } : { visibility: 'hidden' }}
      // keep the focus (and the caret) in the text field
      onMouseDown={(e) => e.preventDefault()}
    >
      {results.map((n, i) => (
        <button
          key={`${n.vault}/${n.path}`}
          role="option"
          aria-selected={i === idx}
          className={`note-result ${i === idx ? 'on' : ''}`}
          onMouseMove={() => onHover(i)}
          onClick={() => onPick(n)}
        >
          <span>{n.title}</span>
          <small>{[n.type, multiVault ? n.vault : null, n.folder.split('/').slice(-1)[0]].filter(Boolean).join(' · ')}</small>
        </button>
      ))}
      <div className="wiki-suggest-foot">
        <BookOpen size={12} /> <kbd>↵</kbd> verknüpfen · <kbd>Esc</kbd>
      </div>
    </div>,
    document.body
  )
}

/** resolves a typed wikilink target against the note index (any vault) */
export function useWikiResolver(): (target: string) => NoteEntry | null {
  const entries = useNotes((s) => s.entries)
  return useCallback((target: string) => resolveWikiTarget(target, entries, ''), [entries])
}
