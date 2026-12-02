/**
 * Small Markdown reader for the note preview: Obsidian-flavoured (wikilinks, embeds, callouts,
 * highlights) and produces a tree, never HTML – raw HTML in a note is shown as text.
 */

export type Inline =
  | { t: 'text'; v: string }
  | { t: 'code'; v: string }
  | { t: 'strong' | 'em' | 'del' | 'mark'; c: Inline[] }
  | { t: 'link'; href: string; c: Inline[] }
  | { t: 'wiki'; target: string; heading?: string; label: string }
  | { t: 'image'; src: string; alt: string; wiki: boolean; width?: number }
  | { t: 'br' }

export interface ListItem {
  c: Inline[]
  /** task list: [ ] / [x] */
  checked?: boolean
  children: Block[]
}

export type Block =
  | { t: 'heading'; level: number; c: Inline[]; id: string }
  | { t: 'para'; c: Inline[] }
  | { t: 'list'; ordered: boolean; start: number; items: ListItem[] }
  | { t: 'quote'; c: Block[] }
  | { t: 'callout'; kind: string; title: Inline[]; c: Block[] }
  | { t: 'code'; lang: string; v: string }
  | { t: 'math'; v: string }
  | { t: 'table'; head: Inline[][]; align: ('left' | 'center' | 'right' | null)[]; rows: Inline[][][] }
  | { t: 'hr' }

/* ───────────── frontmatter ───────────── */

/** splits off YAML frontmatter; `pairs` are its top-level keys with list values joined */
export function splitFrontmatter(text: string): { pairs: [string, string][]; body: string } {
  const m = /^﻿?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text)
  if (!m) return { pairs: [], body: text }
  const pairs: [string, string][] = []
  for (const line of m[1].split(/\r?\n/)) {
    const item = /^\s+-\s*(.*)$/.exec(line)
    if (item && pairs.length) {
      const last = pairs[pairs.length - 1]
      const v = item[1].trim().replace(/^(['"])(.*)\1$/, '$2')
      last[1] = last[1] ? `${last[1]}, ${v}` : v
      continue
    }
    const kv = /^([^\s:#][^:]*):\s*(.*)$/.exec(line)
    if (kv) pairs.push([kv[1].trim(), kv[2].trim().replace(/^\[(.*)\]$/, '$1').replace(/^(['"])(.*)\1$/, '$2')])
  }
  return { pairs, body: text.slice(m[0].length) }
}

/* ───────────── inline ───────────── */

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i
export const isImagePath = (p: string): boolean => IMAGE_EXT.test(p.split(/[?#]/)[0])

function wikiParts(raw: string): { target: string; heading?: string; label?: string } {
  const [ref, label] = raw.split('|')
  const [target, heading] = ref.split('#')
  return { target: target.trim(), ...(heading ? { heading: heading.trim() } : {}), ...(label?.trim() ? { label: label.trim() } : {}) }
}

/** characters that can start an inline construct; everything else is plain text */
const SPECIAL = /[`!\[*_~=<h\\]/

export function parseInline(src: string): Inline[] {
  const out: Inline[] = []
  let buf = ''
  const flush = (): void => {
    if (buf) out.push({ t: 'text', v: buf })
    buf = ''
  }
  const push = (n: Inline): void => {
    flush()
    out.push(n)
  }
  let i = 0
  while (i < src.length) {
    const ch = src[i]
    if (!SPECIAL.test(ch)) {
      buf += ch
      i++
      continue
    }
    const rest = src.slice(i)
    let m: RegExpExecArray | null
    if (ch === '\\' && /^\\[\\`*_{}[\]()#+\-.!|=~<>]/.test(rest)) {
      buf += rest[1]
      i += 2
    } else if (ch === '`' && (m = /^(`+)([\s\S]*?[^`])\1(?!`)/.exec(rest))) {
      push({ t: 'code', v: m[2].trim() })
      i += m[0].length
    } else if (ch === '!' && (m = /^!\[\[([^\]]+)\]\]/.exec(rest))) {
      const p = wikiParts(m[1])
      if (isImagePath(p.target)) {
        const w = Number(p.label)
        push({ t: 'image', src: p.target, alt: p.target, wiki: true, ...(w > 0 ? { width: w } : {}) })
      } else push({ t: 'wiki', target: p.target, ...(p.heading ? { heading: p.heading } : {}), label: p.label ?? p.target })
      i += m[0].length
    } else if (ch === '!' && (m = /^!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/.exec(rest))) {
      const [alt, size] = m[1].split('|')
      const w = Number(size)
      push({ t: 'image', src: m[2], alt: alt.trim(), wiki: false, ...(w > 0 ? { width: w } : {}) })
      i += m[0].length
    } else if (ch === '[' && (m = /^\[\[([^\]]+)\]\]/.exec(rest))) {
      const p = wikiParts(m[1])
      push({ t: 'wiki', target: p.target, ...(p.heading ? { heading: p.heading } : {}), label: p.label ?? (p.heading ? `${p.target} › ${p.heading}` : p.target) })
      i += m[0].length
    } else if (ch === '[' && (m = /^\[((?:[^\[\]]|\[[^\]]*\])+)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/.exec(rest))) {
      push({ t: 'link', href: m[2], c: parseInline(m[1]) })
      i += m[0].length
    } else if ((ch === '*' || ch === '_') && (m = new RegExp(`^\\${ch}\\${ch}(?=\\S)([\\s\\S]*?\\S)\\${ch}\\${ch}`).exec(rest))) {
      push({ t: 'strong', c: parseInline(m[1]) })
      i += m[0].length
    } else if (
      (ch === '*' || ch === '_') &&
      (m = new RegExp(`^\\${ch}(?=\\S)([\\s\\S]*?[^\\s\\${ch}])\\${ch}(?!\\${ch})`).exec(rest)) &&
      // snake_case words are not emphasis
      !(ch === '_' && /\w/.test(src[i - 1] ?? '') )
    ) {
      push({ t: 'em', c: parseInline(m[1]) })
      i += m[0].length
    } else if (ch === '~' && (m = /^~~(?=\S)([\s\S]*?\S)~~/.exec(rest))) {
      push({ t: 'del', c: parseInline(m[1]) })
      i += m[0].length
    } else if (ch === '=' && (m = /^==(?=\S)([\s\S]*?\S)==/.exec(rest))) {
      push({ t: 'mark', c: parseInline(m[1]) })
      i += m[0].length
    } else if (ch === '<' && (m = /^<br\s*\/?>/i.exec(rest))) {
      push({ t: 'br' })
      i += m[0].length
    } else if (ch === '<' && (m = /^<(https?:\/\/[^>\s]+)>/.exec(rest))) {
      push({ t: 'link', href: m[1], c: [{ t: 'text', v: m[1] }] })
      i += m[0].length
    } else if (ch === 'h' && !/\w/.test(src[i - 1] ?? '') && (m = /^https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"]/.exec(rest))) {
      push({ t: 'link', href: m[0], c: [{ t: 'text', v: m[0] }] })
      i += m[0].length
    } else {
      buf += ch
      i++
    }
  }
  flush()
  return out
}

/** plain text of inline nodes, e.g. for heading ids */
export function inlineText(nodes: Inline[]): string {
  return nodes
    .map((n) =>
      n.t === 'text' || n.t === 'code' ? n.v : n.t === 'wiki' ? n.label : n.t === 'image' ? '' : n.t === 'br' ? ' ' : inlineText(n.c)
    )
    .join('')
}

export const headingId = (text: string): string =>
  'h-' +
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')

/* ───────────── blocks ───────────── */

const LIST_RE = /^(\s*)([-*+]|(\d{1,9})[.)])(?:[ \t]+(.*))?$/
const FENCE_RE = /^(\s*)(`{3,}|~{3,})\s*([\w+-]*)/
const HR_RE = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/
const HEADING_RE = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/
const TABLE_SEP_RE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/

const indentOf = (line: string): number => {
  let n = 0
  for (const ch of line) {
    if (ch === ' ') n++
    else if (ch === '\t') n += 4
    else break
  }
  return n
}
const isBlank = (line: string): boolean => !line.trim()

function splitRow(line: string): string[] {
  let s = line.trim()
  if (s.startsWith('|')) s = s.slice(1)
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1)
  // split on unescaped pipes that are not inside [[…|…]] or `code`
  const cells: string[] = []
  let cur = ''
  let depth = 0
  let code = false
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    if (ch === '\\' && s[i + 1] === '|') {
      cur += '|'
      i++
      continue
    }
    if (ch === '`') code = !code
    if (!code && ch === '[' && s[i + 1] === '[') depth++
    if (!code && ch === ']' && s[i + 1] === ']') depth = Math.max(0, depth - 1)
    if (ch === '|' && !code && depth === 0) {
      cells.push(cur.trim())
      cur = ''
    } else cur += ch
  }
  cells.push(cur.trim())
  return cells
}

/** removes `n` columns of indentation (tabs count as 4) */
function dedent(line: string, n: number): string {
  let i = 0
  let col = 0
  while (i < line.length && col < n && (line[i] === ' ' || line[i] === '\t')) {
    col += line[i] === '\t' ? 4 : 1
    i++
  }
  return line.slice(i)
}

const isBlockStart = (line: string): boolean =>
  HEADING_RE.test(line) || FENCE_RE.test(line) || /^\s*>/.test(line) || LIST_RE.test(line) || HR_RE.test(line) || /^\s*\$\$/.test(line)

function parseLines(lines: string[]): Block[] {
  const out: Block[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (isBlank(line)) {
      i++
      continue
    }
    let m: RegExpExecArray | null

    if ((m = FENCE_RE.exec(line))) {
      const fence = m[2]
      const pad = m[1].length
      const body: string[] = []
      i++
      while (i < lines.length && !new RegExp(`^\\s*${fence[0] === '`' ? '`' : '~'}{${fence.length},}\\s*$`).test(lines[i])) {
        body.push(dedent(lines[i], pad))
        i++
      }
      i++
      out.push({ t: 'code', lang: m[3].toLowerCase(), v: body.join('\n') })
      continue
    }

    if (/^\s*\$\$/.test(line)) {
      const first = line.trim().slice(2)
      if (first.endsWith('$$') && first.length > 2) {
        out.push({ t: 'math', v: first.slice(0, -2).trim() })
        i++
        continue
      }
      const body: string[] = first ? [first] : []
      i++
      while (i < lines.length && !/\$\$\s*$/.test(lines[i])) body.push(lines[i++])
      if (i < lines.length) {
        const last = lines[i].replace(/\$\$\s*$/, '').trim()
        if (last) body.push(last)
        i++
      }
      out.push({ t: 'math', v: body.join('\n').trim() })
      continue
    }

    if ((m = HEADING_RE.exec(line))) {
      const c = parseInline(m[2] ?? '')
      out.push({ t: 'heading', level: m[1].length, c, id: headingId(inlineText(c)) })
      i++
      continue
    }

    if (HR_RE.test(line)) {
      out.push({ t: 'hr' })
      i++
      continue
    }

    if (/^\s*>/.test(line)) {
      const body: string[] = []
      while (i < lines.length && /^\s*>/.test(lines[i])) body.push(lines[i++].replace(/^\s*> ?/, ''))
      const head = /^\[!([\w-]+)\][+-]?\s*(.*)$/.exec(body[0] ?? '')
      if (head) {
        const title = head[2].trim() || head[1][0].toUpperCase() + head[1].slice(1)
        out.push({ t: 'callout', kind: head[1].toLowerCase(), title: parseInline(title), c: parseLines(body.slice(1)) })
      } else out.push({ t: 'quote', c: parseLines(body) })
      continue
    }

    if (LIST_RE.test(line)) {
      const first = LIST_RE.exec(line)!
      const base = indentOf(line)
      const ordered = first[3] !== undefined
      const items: ListItem[] = []
      while (i < lines.length) {
        const lm = LIST_RE.exec(lines[i])
        if (!lm || indentOf(lines[i]) !== base || (lm[3] !== undefined) !== ordered) break
        // continuation: following lines indented deeper than the marker (blank lines in between allowed)
        const childLines: string[] = []
        let j = i + 1
        while (j < lines.length) {
          if (isBlank(lines[j])) {
            const next = lines.slice(j).find((l) => !isBlank(l))
            if (next === undefined || indentOf(next) <= base) break
            childLines.push('')
            j++
            continue
          }
          if (indentOf(lines[j]) <= base) break
          childLines.push(lines[j])
          j++
        }
        const pad = Math.min(...childLines.filter((l) => !isBlank(l)).map(indentOf), Infinity)
        let text = lm[4] ?? ''
        let checked: boolean | undefined
        const task = /^\[([ xX/-])\]\s*(.*)$/.exec(text)
        if (task) {
          checked = task[1] !== ' '
          text = task[2]
        }
        // lazy continuation of the item's first paragraph
        const dedented = childLines.map((l) => (isBlank(l) ? '' : dedent(l, pad === Infinity ? 0 : pad)))
        let k = 0
        while (k < dedented.length && !isBlank(dedented[k]) && !isBlockStart(dedented[k])) text += ' ' + dedented[k++].trim()
        items.push({
          c: parseInline(text).flatMap(splitHardBreaks),
          ...(checked !== undefined ? { checked } : {}),
          children: parseLines(dedented.slice(k))
        })
        i = j
        while (i < lines.length && isBlank(lines[i])) {
          const next = lines.slice(i).find((l) => !isBlank(l))
          if (next && LIST_RE.test(next) && indentOf(next) === base) i++
          else break
        }
      }
      out.push({ t: 'list', ordered, start: ordered ? Number(first[3]) : 1, items })
      continue
    }

    if (line.includes('|') && i + 1 < lines.length && TABLE_SEP_RE.test(lines[i + 1]) && lines[i + 1].includes('-')) {
      const head = splitRow(line)
      const align = splitRow(lines[i + 1]).map((c) =>
        c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : c.startsWith(':') ? 'left' : null
      )
      i += 2
      const rows: Inline[][][] = []
      while (i < lines.length && !isBlank(lines[i]) && lines[i].includes('|')) {
        const cells = splitRow(lines[i])
        rows.push(head.map((_, k) => parseInline(cells[k] ?? '').flatMap(splitHardBreaks)))
        i++
      }
      out.push({ t: 'table', head: head.map((h) => parseInline(h)), align: head.map((_, k) => align[k] ?? null), rows })
      continue
    }

    // paragraph: until a blank line or the start of another block
    const para: string[] = [line.trim()]
    i++
    while (i < lines.length && !isBlank(lines[i]) && !isBlockStart(lines[i]) && !(lines[i].includes('|') && TABLE_SEP_RE.test(lines[i + 1] ?? ''))) {
      para.push(lines[i].trim())
      i++
    }
    // two trailing spaces or a backslash = hard line break; other newlines are soft (Obsidian shows them as breaks too)
    out.push({ t: 'para', c: parseInline(para.join(' ')).flatMap(splitHardBreaks) })
  }
  return out
}

/** text nodes carry U+2028 where a line ended; Obsidian shows each line on its own */
function splitHardBreaks(n: Inline): Inline[] {
  if (n.t !== 'text' || !n.v.includes(' ')) return [n]
  const parts = n.v.split(' ')
  return parts.flatMap((p, k) => (k ? [{ t: 'br' } as Inline, ...(p ? [{ t: 'text', v: p } as Inline] : [])] : p ? [{ t: 'text', v: p } as Inline] : []))
}

export function parseMarkdown(text: string): Block[] {
  return parseLines(
    text
      .replace(/\r\n?/g, '\n')
      // Obsidian comments are hidden
      .replace(/%%[\s\S]*?%%/g, '')
      .split('\n')
  )
}

/* ───────────── links inside a note ───────────── */

/** the note a wikilink points to: by path, then by file name; same vault first */
export function resolveWikiTarget<T extends { vault: string; path: string; title: string; aliases?: string[] }>(
  target: string,
  entries: T[],
  vault: string
): T | null {
  const t = target.replace(/\.md$/i, '').replace(/\\/g, '/').trim().toLowerCase()
  if (!t) return null
  const same = entries.filter((e) => e.vault === vault)
  const pools = [same, entries]
  for (const pool of pools) {
    const byPath = pool.find((e) => e.path.replace(/\.md$/i, '').toLowerCase() === t || e.path.replace(/\.md$/i, '').toLowerCase().endsWith('/' + t))
    if (byPath) return byPath
    const byTitle = pool.find((e) => e.title.toLowerCase() === t)
    if (byTitle) return byTitle
    const byAlias = pool.find((e) => e.aliases?.some((a) => a.toLowerCase() === t))
    if (byAlias) return byAlias
  }
  return null
}
