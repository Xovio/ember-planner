import { describe, expect, it } from 'vitest'
import { inlineText, parseInline, parseMarkdown, resolveWikiTarget, splitFrontmatter, type Block } from './markdown'

describe('splitFrontmatter', () => {
  it('returns key/value pairs and the body', () => {
    const { pairs, body } = splitFrontmatter('---\nType: Biome\ntags:\n  - biome\n  - wald\naliases: [A, B]\n---\n# Titel\n')
    expect(pairs).toEqual([
      ['Type', 'Biome'],
      ['tags', 'biome, wald'],
      ['aliases', 'A, B']
    ])
    expect(body).toBe('# Titel\n')
    expect(splitFrontmatter('Text').body).toBe('Text')
  })
})

describe('parseInline', () => {
  it('reads emphasis, code, highlight and strike', () => {
    expect(parseInline('**fett** und *kursiv* `code` ==wichtig== ~~weg~~')).toEqual([
      { t: 'strong', c: [{ t: 'text', v: 'fett' }] },
      { t: 'text', v: ' und ' },
      { t: 'em', c: [{ t: 'text', v: 'kursiv' }] },
      { t: 'text', v: ' ' },
      { t: 'code', v: 'code' },
      { t: 'text', v: ' ' },
      { t: 'mark', c: [{ t: 'text', v: 'wichtig' }] },
      { t: 'text', v: ' ' },
      { t: 'del', c: [{ t: 'text', v: 'weg' }] }
    ])
  })

  it('reads wikilinks with heading and alias, and image embeds', () => {
    expect(parseInline('[[Mira#Werkstatt|die Schmiedin]] ![[Pasted image 1.png|300]] ![[Karte]]')).toEqual([
      { t: 'wiki', target: 'Mira', heading: 'Werkstatt', label: 'die Schmiedin' },
      { t: 'text', v: ' ' },
      { t: 'image', src: 'Pasted image 1.png', alt: 'Pasted image 1.png', wiki: true, width: 300 },
      { t: 'text', v: ' ' },
      { t: 'wiki', target: 'Karte', label: 'Karte' }
    ])
  })

  it('reads links, images and bare URLs; keeps HTML and snake_case as text', () => {
    expect(parseInline('[Seite](https://a.de) ![Bild](Exported%20image.jpeg) https://b.de.')).toEqual([
      { t: 'link', href: 'https://a.de', c: [{ t: 'text', v: 'Seite' }] },
      { t: 'text', v: ' ' },
      { t: 'image', src: 'Exported%20image.jpeg', alt: 'Bild', wiki: false },
      { t: 'text', v: ' ' },
      { t: 'link', href: 'https://b.de', c: [{ t: 'text', v: 'https://b.de' }] },
      { t: 'text', v: '.' }
    ])
    expect(parseInline('<script>x</script> snake_case_name')).toEqual([{ t: 'text', v: '<script>x</script> snake_case_name' }])
    expect(parseInline('a<br>b')).toEqual([{ t: 'text', v: 'a' }, { t: 'br' }, { t: 'text', v: 'b' }])
  })
})

const kinds = (blocks: Block[]): string[] => blocks.map((b) => b.t)

describe('parseMarkdown', () => {
  it('reads headings, paragraphs with line breaks and rules', () => {
    const b = parseMarkdown('# Der Weinende Wald\nZeile eins\nZeile zwei\n\n---\n## Ökologie')
    expect(kinds(b)).toEqual(['heading', 'para', 'hr', 'heading'])
    expect(b[0]).toMatchObject({ level: 1, id: 'h-der-weinende-wald' })
    expect((b[1] as Extract<Block, { t: 'para' }>).c).toEqual([{ t: 'text', v: 'Zeile eins' }, { t: 'br' }, { t: 'text', v: 'Zeile zwei' }])
    expect(b[3]).toMatchObject({ id: 'h-okologie' })
  })

  it('reads nested and task lists', () => {
    const b = parseMarkdown('- eins\n  - unter\n    weiter\n- [x] erledigt\n\n1. a\n2. b')
    expect(kinds(b)).toEqual(['list', 'list'])
    const ul = b[0] as Extract<Block, { t: 'list' }>
    expect(ul.items).toHaveLength(2)
    expect(inlineText(ul.items[0].c)).toBe('eins')
    const sub = ul.items[0].children[0] as Extract<Block, { t: 'list' }>
    expect(inlineText(sub.items[0].c)).toBe('unter weiter')
    expect(ul.items[1].checked).toBe(true)
    expect(b[1]).toMatchObject({ ordered: true, start: 1 })
  })

  it('reads tables with pipes inside wikilinks', () => {
    const b = parseMarkdown('| Kategorie | Beschreibung |\n|---|:--:|\n| Ort | [[Mira|M]] |\n| Leer |')
    const t = b[0] as Extract<Block, { t: 'table' }>
    expect(t.t).toBe('table')
    expect(t.align).toEqual([null, 'center'])
    expect(t.rows[0][1]).toEqual([{ t: 'wiki', target: 'Mira', label: 'M' }])
    expect(t.rows[1][1]).toEqual([])
  })

  it('reads callouts, quotes, code, math and hides comments', () => {
    const b = parseMarkdown('> [!info] Wichtiger Hinweis\n> Text\n\n> Zitat\n\n```text\n# kein Titel\n```\n\n$$\nx^2\n$$\n%%geheim%%')
    expect(kinds(b)).toEqual(['callout', 'quote', 'code', 'math'])
    expect(b[0]).toMatchObject({ kind: 'info', title: [{ t: 'text', v: 'Wichtiger Hinweis' }] })
    expect(b[2]).toEqual({ t: 'code', lang: 'text', v: '# kein Titel' })
    expect(b[3]).toEqual({ t: 'math', v: 'x^2' })
  })

  it('callouts without a title use the kind', () => {
    expect(parseMarkdown('> [!danger]\n> Vorsicht')[0]).toMatchObject({ title: [{ t: 'text', v: 'Danger' }] })
  })
})

describe('resolveWikiTarget', () => {
  const notes = [
    { vault: 'A', path: 'NPCs/Mira.md', title: 'Mira', aliases: ['Eisenmira'] },
    { vault: 'B', path: 'Mira.md', title: 'Mira', aliases: [] },
    { vault: 'A', path: 'Orte/Stadt.md', title: 'Stadt', aliases: [] }
  ]
  it('prefers the same vault and finds paths, names and aliases', () => {
    expect(resolveWikiTarget('Mira', notes, 'B')).toBe(notes[1])
    expect(resolveWikiTarget('Mira', notes, 'A')).toBe(notes[0])
    expect(resolveWikiTarget('Orte/Stadt', notes, 'A')).toBe(notes[2])
    expect(resolveWikiTarget('eisenmira', notes, 'B')).toBe(notes[0])
    expect(resolveWikiTarget('Fehlt', notes, 'A')).toBeNull()
  })
})
