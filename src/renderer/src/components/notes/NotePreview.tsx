import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  Bug,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Flame,
  HelpCircle,
  Info,
  Lightbulb,
  ListChecks,
  Pencil,
  Quote,
  X,
  XCircle,
  type LucideIcon
} from 'lucide-react'
import {
  headingId,
  parseMarkdown,
  resolveWikiTarget,
  splitFrontmatter,
  type Block,
  type Inline,
  type ListItem
} from '@shared/markdown'
import { linkOf, resolveLink, type NoteLink } from '@shared/notes'
import { api } from '../../lib/api'
import { closePreview, noteAbsPath, openNote, previewBack, pushPreview, useNotes } from '../../lib/notes'

const CALLOUTS: Record<string, { icon: LucideIcon; tone: string }> = {
  note: { icon: Pencil, tone: 'blue' },
  info: { icon: Info, tone: 'blue' },
  todo: { icon: ListChecks, tone: 'blue' },
  abstract: { icon: ClipboardList, tone: 'teal' },
  summary: { icon: ClipboardList, tone: 'teal' },
  tldr: { icon: ClipboardList, tone: 'teal' },
  tip: { icon: Lightbulb, tone: 'teal' },
  hint: { icon: Lightbulb, tone: 'teal' },
  important: { icon: Lightbulb, tone: 'teal' },
  success: { icon: CheckCircle2, tone: 'green' },
  check: { icon: CheckCircle2, tone: 'green' },
  done: { icon: CheckCircle2, tone: 'green' },
  question: { icon: HelpCircle, tone: 'amber' },
  help: { icon: HelpCircle, tone: 'amber' },
  faq: { icon: HelpCircle, tone: 'amber' },
  warning: { icon: AlertTriangle, tone: 'amber' },
  caution: { icon: AlertTriangle, tone: 'amber' },
  attention: { icon: AlertTriangle, tone: 'amber' },
  failure: { icon: XCircle, tone: 'red' },
  fail: { icon: XCircle, tone: 'red' },
  missing: { icon: XCircle, tone: 'red' },
  danger: { icon: Flame, tone: 'red' },
  error: { icon: Flame, tone: 'red' },
  bug: { icon: Bug, tone: 'red' },
  example: { icon: ListChecks, tone: 'violet' },
  quote: { icon: Quote, tone: 'grey' },
  cite: { icon: Quote, tone: 'grey' }
}

/** what links and images inside the shown note need */
interface Ctx {
  link: NoteLink
  abs: string | null
  follow: (target: string, heading?: string) => void
  known: (target: string) => boolean
}

/**
 * Reading view of an Obsidian note on the right edge: frontmatter, text, tables, callouts,
 * images from the vault. Wikilinks open the next note here, "Zurück" returns.
 */
export function NotePreview(): React.JSX.Element | null {
  const stack = useNotes((s) => s.preview)
  const entries = useNotes((s) => s.entries)
  const current = stack[stack.length - 1]
  const [text, setText] = useState<string | null | undefined>(undefined)
  const bodyRef = useRef<HTMLDivElement>(null)

  // after a rename/move in Obsidian, read the note where it is now
  const entry = current ? resolveLink(current.link, entries) : null
  const link = current ? (entry ? linkOf(entry) : current.link) : null
  const abs = link ? noteAbsPath(link) : null

  useEffect(() => {
    if (!abs || !api.obsidian) {
      setText(current ? null : undefined)
      return
    }
    let live = true
    setText(undefined)
    void api.obsidian.read(abs).then((t) => live && setText(t))
    return () => {
      live = false
    }
  }, [abs, current])

  const doc = useMemo(() => (typeof text === 'string' ? splitFrontmatter(text) : null), [text])
  const blocks = useMemo(() => (doc ? parseMarkdown(doc.body) : []), [doc])

  // scroll to the top, or to the heading a link named
  useEffect(() => {
    const el = bodyRef.current
    if (!el || !doc) return
    const id = current?.heading ? headingId(current.heading) : null
    const target = id ? el.querySelector(`[id="${CSS.escape(id)}"]`) : null
    if (target) target.scrollIntoView({ block: 'start' })
    else el.scrollTop = 0
  }, [doc, current])

  useEffect(() => {
    if (!current) return
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        closePreview()
      } else if (e.key === 'Backspace' && e.altKey) previewBack()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [current])

  if (!current || !link) return null

  const ctx: Ctx = {
    link,
    abs,
    follow: (target, heading) => {
      if (!target) {
        // [[#Überschrift]] inside the same note
        const el = heading ? bodyRef.current?.querySelector(`[id="${CSS.escape(headingId(heading))}"]`) : null
        el?.scrollIntoView({ block: 'start', behavior: 'smooth' })
        return
      }
      const hit = resolveWikiTarget(target, entries, link.vault)
      if (hit) pushPreview(linkOf(hit), heading)
    },
    known: (target) => !target || !!resolveWikiTarget(target, entries, link.vault)
  }

  return (
    <div className="note-preview-backdrop" onMouseDown={(e) => e.target === e.currentTarget && closePreview()}>
      <aside className="note-preview" role="dialog" aria-label={`Notiz ${link.title}`}>
        <header className="note-preview-head">
          {stack.length > 1 && (
            <button className="icon-btn sm" onClick={previewBack} title="Zurück (Alt+←)" aria-label="Zurück">
              <ArrowLeft size={16} />
            </button>
          )}
          <div className="note-preview-title">
            <small>
              {[entry?.type, link.vault, entry?.folder.split('/').slice(-2).join(' / ')].filter(Boolean).join(' · ')}
            </small>
            <h2>{entry?.title ?? link.title}</h2>
          </div>
          <button className="btn btn-outline sm" onClick={() => void openNote(link)} title="In Obsidian öffnen">
            <ExternalLink size={14} /> Obsidian
          </button>
          <button className="icon-btn sm" onClick={closePreview} title="Schließen (Esc)" aria-label="Schließen">
            <X size={16} />
          </button>
        </header>
        <div className="note-preview-body" ref={bodyRef}>
          {text === undefined ? (
            <p className="empty-mini">Wird gelesen …</p>
          ) : text === null ? (
            <p className="empty-mini">
              Diese Notiz lässt sich nicht lesen. Ist der Vault „{link.vault}“ in den Optionen eingeschaltet, und gibt es die
              Datei noch?
            </p>
          ) : (
            <>
              {doc && doc.pairs.length > 0 && (
                <dl className="note-props">
                  {doc.pairs.map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v || '–'}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <div className="md">
                <Blocks blocks={blocks} ctx={ctx} />
                {blocks.length === 0 && <p className="empty-mini">Diese Notiz ist leer.</p>}
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  )
}

function Blocks({ blocks, ctx }: { blocks: Block[]; ctx: Ctx }): React.JSX.Element {
  return (
    <>
      {blocks.map((b, i) => (
        <BlockView key={i} b={b} ctx={ctx} />
      ))}
    </>
  )
}

function BlockView({ b, ctx }: { b: Block; ctx: Ctx }): React.JSX.Element {
  switch (b.t) {
    case 'heading': {
      const H = `h${Math.min(6, b.level + 1)}` as 'h2'
      return (
        <H id={b.id} className={`md-h${b.level}`}>
          <Inlines nodes={b.c} ctx={ctx} />
        </H>
      )
    }
    case 'para':
      return (
        <p>
          <Inlines nodes={b.c} ctx={ctx} />
        </p>
      )
    case 'hr':
      return <hr />
    case 'code':
      return (
        <pre className="md-code" data-lang={b.lang || undefined}>
          <code>{b.v}</code>
        </pre>
      )
    case 'math':
      return <pre className="md-code md-math">{b.v}</pre>
    case 'quote':
      return (
        <blockquote>
          <Blocks blocks={b.c} ctx={ctx} />
        </blockquote>
      )
    case 'callout': {
      const c = CALLOUTS[b.kind] ?? CALLOUTS.note
      const Icon = c.icon
      return (
        <div className={`md-callout tone-${c.tone}`}>
          <div className="md-callout-title">
            <Icon size={15} />
            <span>
              <Inlines nodes={b.title} ctx={ctx} />
            </span>
          </div>
          {b.c.length > 0 && (
            <div className="md-callout-body">
              <Blocks blocks={b.c} ctx={ctx} />
            </div>
          )}
        </div>
      )
    }
    case 'list': {
      const items = b.items.map((it, i) => <Item key={i} it={it} ctx={ctx} />)
      return b.ordered ? (
        <ol start={b.start !== 1 ? b.start : undefined}>{items}</ol>
      ) : (
        <ul className={b.items.some((it) => it.checked !== undefined) ? 'md-tasks' : undefined}>{items}</ul>
      )
    }
    case 'table':
      return (
        <div className="md-table">
          <table>
            <thead>
              <tr>
                {b.head.map((h, i) => (
                  <th key={i} style={b.align[i] ? { textAlign: b.align[i]! } : undefined}>
                    <Inlines nodes={h} ctx={ctx} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((cell, k) => (
                    <td key={k} style={b.align[k] ? { textAlign: b.align[k]! } : undefined}>
                      <Inlines nodes={cell} ctx={ctx} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
  }
}

function Item({ it, ctx }: { it: ListItem; ctx: Ctx }): React.JSX.Element {
  return (
    <li className={it.checked !== undefined ? `md-task ${it.checked ? 'done' : ''}` : undefined}>
      {it.checked !== undefined && <input type="checkbox" checked={it.checked} readOnly tabIndex={-1} aria-label={it.checked ? 'erledigt' : 'offen'} />}
      <Inlines nodes={it.c} ctx={ctx} />
      {it.children.length > 0 && <Blocks blocks={it.children} ctx={ctx} />}
    </li>
  )
}

const SAFE_LINK = /^(https?:|mailto:)/i

function Inlines({ nodes, ctx }: { nodes: Inline[]; ctx: Ctx }): React.JSX.Element {
  return (
    <>
      {nodes.map((n, i) => {
        switch (n.t) {
          case 'text':
            return <span key={i}>{n.v}</span>
          case 'code':
            return <code key={i}>{n.v}</code>
          case 'br':
            return <br key={i} />
          case 'strong':
            return (
              <strong key={i}>
                <Inlines nodes={n.c} ctx={ctx} />
              </strong>
            )
          case 'em':
            return (
              <em key={i}>
                <Inlines nodes={n.c} ctx={ctx} />
              </em>
            )
          case 'del':
            return (
              <del key={i}>
                <Inlines nodes={n.c} ctx={ctx} />
              </del>
            )
          case 'mark':
            return (
              <mark key={i}>
                <Inlines nodes={n.c} ctx={ctx} />
              </mark>
            )
          case 'link': {
            const href = n.href
            if (SAFE_LINK.test(href))
              return (
                <a
                  key={i}
                  href={href}
                  title={href}
                  onClick={(e) => {
                    e.preventDefault()
                    void api.launcher?.open([href])
                  }}
                >
                  <Inlines nodes={n.c} ctx={ctx} />
                </a>
              )
            // a Markdown link to another note: [Text](Ordner/Notiz.md)
            let target = href
            try {
              target = decodeURIComponent(href)
            } catch {
              /* as written */
            }
            const [file, heading] = target.split('#')
            return (
              <WikiLink key={i} target={file} heading={heading} ctx={ctx}>
                <Inlines nodes={n.c} ctx={ctx} />
              </WikiLink>
            )
          }
          case 'wiki':
            return (
              <WikiLink key={i} target={n.target} heading={n.heading} ctx={ctx}>
                {n.label}
              </WikiLink>
            )
          case 'image':
            return <VaultImage key={i} src={n.src} alt={n.alt} width={n.width} ctx={ctx} />
        }
      })}
    </>
  )
}

function WikiLink({
  target,
  heading,
  ctx,
  children
}: {
  target: string
  heading?: string
  ctx: Ctx
  children: React.ReactNode
}): React.JSX.Element {
  if (!ctx.known(target))
    return (
      <span className="md-wiki missing" title={`„${target}“ gibt es in den eingelesenen Vaults nicht`}>
        {children}
      </span>
    )
  return (
    <button type="button" className="md-wiki" onClick={() => ctx.follow(target, heading)}>
      {children}
    </button>
  )
}

function VaultImage({ src, alt, width, ctx }: { src: string; alt: string; width?: number; ctx: Ctx }): React.JSX.Element {
  const [url, setUrl] = useState<string | null | undefined>(undefined)
  const remote = /^https?:/i.test(src)
  useEffect(() => {
    if (remote) return
    if (!ctx.abs || !api.obsidian) return setUrl(null)
    let live = true
    void api.obsidian.image(ctx.abs, src).then((u) => live && setUrl(u))
    return () => {
      live = false
    }
  }, [src, ctx.abs, remote])
  // pictures from the web are not loaded: a note should not make the app call other servers
  if (remote)
    return (
      <span className="md-img-missing" title={src}>
        Bild aus dem Netz: {alt || src}
      </span>
    )
  if (url === undefined) return <span className="md-img-loading" />
  if (url === null)
    return (
      <span className="md-img-missing" title={src}>
        Bild nicht gefunden: {alt || src}
      </span>
    )
  return <img className="md-img" src={url} alt={alt} style={width ? { width, maxWidth: '100%' } : undefined} />
}
