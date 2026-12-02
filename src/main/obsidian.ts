import { app, dialog, ipcMain, shell, type BrowserWindow } from 'electron'
import { execFile } from 'child_process'
import { watch, type FSWatcher } from 'fs'
import { open, readdir, readFile, stat } from 'fs/promises'
import { basename, dirname, extname, join, relative } from 'path'
import {
  folderOf,
  isInside,
  obsidianUri,
  parseFrontmatter,
  parseObsidianRegistry,
  titleOf,
  type NoteEntry,
  type VaultRef
} from '@shared/notes'

/** frontmatter lives at the top; reading more of each note would only cost time */
const HEAD_BYTES = 4096
const SKIP_DIRS = new Set(['.obsidian', '.trash', '.git', 'node_modules'])
const DEBOUNCE_MS = 800
const COLD_START_MS = 3500

/** whether Obsidian is open right now; null when that cannot be told (not Windows, tasklist failed) */
function obsidianRunning(): Promise<boolean | null> {
  if (process.platform !== 'win32') return Promise.resolve(null)
  return new Promise((resolve) => {
    execFile('tasklist', ['/FI', 'IMAGENAME eq Obsidian.exe', '/NH'], { windowsHide: true, timeout: 3000 }, (err, out) =>
      resolve(err ? null : /obsidian\.exe/i.test(out))
    )
  })
}

async function readHead(file: string): Promise<string> {
  const fh = await open(file, 'r')
  try {
    const buf = Buffer.alloc(HEAD_BYTES)
    const { bytesRead } = await fh.read(buf, 0, HEAD_BYTES, 0)
    return buf.subarray(0, bytesRead).toString('utf8')
  } finally {
    await fh.close()
  }
}

async function readJson(file: string): Promise<Record<string, unknown>> {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as Record<string, unknown>
  } catch {
    return {}
  }
}

/** template folders (core Templates plugin and Templater) – their notes are blueprints, not content */
async function templateFolders(vaultPath: string): Promise<string[]> {
  const cfg = join(vaultPath, '.obsidian')
  const [core, templater] = await Promise.all([
    readJson(join(cfg, 'templates.json')),
    readJson(join(cfg, 'plugins', 'templater-obsidian', 'data.json'))
  ])
  return [core.folder, templater.templates_folder]
    .filter((f): f is string => typeof f === 'string')
    .map((f) => f.trim().replace(/^\/+|\/+$/g, '').toLowerCase())
    .filter(Boolean)
}

const IMAGE_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.bmp': 'image/bmp',
  '.avif': 'image/avif'
}
const MAX_NOTE_BYTES = 2 * 1024 * 1024
const MAX_IMAGE_BYTES = 15 * 1024 * 1024

interface VaultScan {
  notes: NoteEntry[]
  /** images by lower-case file name, for `![[Pasted image ….png]]` */
  images: Map<string, string[]>
}

/** all Markdown notes (and image files) of one vault – read only, nothing is ever written */
export async function scanVault(v: VaultRef): Promise<VaultScan> {
  const out: NoteEntry[] = []
  const images = new Map<string, string[]>()
  const skip = await templateFolders(v.path)
  const walk = async (dir: string): Promise<void> => {
    let items
    try {
      items = await readdir(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const it of items) {
      const abs = join(dir, it.name)
      if (it.isDirectory()) {
        if (!SKIP_DIRS.has(it.name) && !it.name.startsWith('.')) await walk(abs)
        continue
      }
      if (!it.isFile()) continue
      if (IMAGE_TYPES[extname(it.name).toLowerCase()]) {
        const key = it.name.toLowerCase()
        images.set(key, [...(images.get(key) ?? []), abs])
        continue
      }
      if (!it.name.toLowerCase().endsWith('.md')) continue
      const path = relative(v.path, abs).split('\\').join('/')
      const lower = path.toLowerCase()
      if (skip.some((f) => lower.startsWith(`${f}/`))) continue
      try {
        const [head, st] = await Promise.all([readHead(abs), stat(abs)])
        const fm = parseFrontmatter(head)
        out.push({
          vault: v.name,
          path,
          title: titleOf(path),
          folder: folderOf(path),
          ...(fm.type ? { type: fm.type } : {}),
          tags: fm.tags,
          aliases: fm.aliases,
          mtime: st.mtimeMs
        })
      } catch {
        /* unreadable file (e.g. being synced right now) – skipped until the next change */
      }
    }
  }
  await walk(v.path)
  return { notes: out, images }
}

async function isFileUnder(abs: string, root: string, maxBytes: number): Promise<boolean> {
  if (!isInside(abs, root)) return false
  try {
    const st = await stat(abs)
    return st.isFile() && st.size <= maxBytes
  } catch {
    return false
  }
}

/** keeps an index of the chosen vaults and refreshes it when files change */
class VaultIndex {
  private vaults: VaultRef[] = []
  private entries = new Map<string, NoteEntry[]>()
  private images = new Map<string, Map<string, string[]>>()
  private watchers = new Map<string, FSWatcher>()
  private timers = new Map<string, NodeJS.Timeout>()

  constructor(private notify: (entries: NoteEntry[]) => void) {}

  all(): NoteEntry[] {
    return this.vaults.flatMap((v) => this.entries.get(v.path) ?? [])
  }

  async set(vaults: VaultRef[]): Promise<NoteEntry[]> {
    const valid: VaultRef[] = []
    for (const v of vaults) {
      try {
        if ((await stat(v.path)).isDirectory()) valid.push(v)
      } catch {
        /* folder gone or drive not connected */
      }
    }
    const keep = new Set(valid.map((v) => v.path))
    for (const [path, w] of this.watchers) {
      if (keep.has(path)) continue
      w.close()
      this.watchers.delete(path)
      this.entries.delete(path)
      this.images.delete(path)
    }
    this.vaults = valid
    await Promise.all(valid.map((v) => this.refresh(v)))
    for (const v of valid) this.watch(v)
    return this.all()
  }

  /** the absolute path lies inside one of the indexed vaults */
  allows(absPath: string): boolean {
    return absPath.toLowerCase().endsWith('.md') && this.vaults.some((v) => isInside(absPath, v.path))
  }

  private vaultOf(absPath: string): VaultRef | undefined {
    return this.vaults.find((v) => isInside(absPath, v.path))
  }

  /** text of a note inside an indexed vault, or null */
  async read(absPath: string): Promise<string | null> {
    const v = this.vaultOf(absPath)
    if (!v || !absPath.toLowerCase().endsWith('.md') || !(await isFileUnder(absPath, v.path, MAX_NOTE_BYTES))) return null
    try {
      return await readFile(absPath, 'utf8')
    } catch {
      return null
    }
  }

  /**
   * An image a note embeds, as a data URL: `ref` relative to the note, to the vault root, or –
   * like Obsidian's `![[name.png]]` – just a file name found anywhere in the vault.
   */
  async image(noteAbsPath: string, ref: string): Promise<string | null> {
    const v = this.vaultOf(noteAbsPath)
    if (!v || /^[a-z][a-z0-9+.-]*:/i.test(ref)) return null
    let name = ref.split(/[?#]/)[0]
    try {
      name = decodeURIComponent(name)
    } catch {
      /* keep as written */
    }
    if (!IMAGE_TYPES[extname(name).toLowerCase()]) return null
    const candidates = [join(dirname(noteAbsPath), name), join(v.path, name)]
    const byName = this.images.get(v.path)?.get(basename(name).toLowerCase()) ?? []
    // with several files of that name, prefer the one closest to the note
    candidates.push(...[...byName].sort((a, b) => Number(!isInside(a, dirname(noteAbsPath))) - Number(!isInside(b, dirname(noteAbsPath)))))
    for (const abs of candidates) {
      if (!(await isFileUnder(abs, v.path, MAX_IMAGE_BYTES))) continue
      try {
        const data = await readFile(abs)
        return `data:${IMAGE_TYPES[extname(abs).toLowerCase()]};base64,${data.toString('base64')}`
      } catch {
        /* try the next one */
      }
    }
    return null
  }

  private async refresh(v: VaultRef): Promise<void> {
    const scan = await scanVault(v)
    this.entries.set(v.path, scan.notes)
    this.images.set(v.path, scan.images)
  }

  private watch(v: VaultRef): void {
    if (this.watchers.has(v.path)) return
    try {
      const w = watch(v.path, { recursive: true }, (_type, file) => {
        const f = String(file ?? '')
        if (f.split(/[\\/]/).some((p) => SKIP_DIRS.has(p))) return
        clearTimeout(this.timers.get(v.path))
        this.timers.set(
          v.path,
          setTimeout(() => {
            if (!this.vaults.some((x) => x.path === v.path)) return
            void this.refresh(v).then(() => this.notify(this.all()))
          }, DEBOUNCE_MS)
        )
      })
      w.on('error', () => {
        w.close()
        this.watchers.delete(v.path)
      })
      this.watchers.set(v.path, w)
    } catch {
      /* watching is a bonus; the index still works, it just refreshes on the next start */
    }
  }

  close(): void {
    for (const w of this.watchers.values()) w.close()
    for (const t of this.timers.values()) clearTimeout(t)
    this.watchers.clear()
  }
}

export function registerObsidianIpc(win: () => BrowserWindow | null): () => void {
  const index = new VaultIndex((entries) => win()?.webContents.send('obsidian:changed', entries))

  ipcMain.handle('obsidian:discover', async (): Promise<VaultRef[]> => {
    try {
      return parseObsidianRegistry(await readFile(join(app.getPath('appData'), 'obsidian', 'obsidian.json'), 'utf8'))
    } catch {
      return []
    }
  })

  ipcMain.handle('obsidian:index', (_e, vaults: VaultRef[]) =>
    index.set(Array.isArray(vaults) ? vaults.filter((v) => typeof v?.path === 'string' && typeof v?.name === 'string') : [])
  )

  ipcMain.handle('obsidian:open', async (_e, absPath: string): Promise<boolean> => {
    if (typeof absPath !== 'string' || !index.allows(absPath)) return false
    const uri = obsidianUri(absPath)
    const wasRunning = await obsidianRunning()
    await shell.openExternal(uri)
    // a cold start restores the last workspace and drops the requested note; ask once more when it is up
    if (wasRunning === false) setTimeout(() => void shell.openExternal(uri).catch(() => {}), COLD_START_MS)
    return true
  })

  ipcMain.handle('obsidian:read', (_e, absPath: string) => (typeof absPath === 'string' ? index.read(absPath) : null))

  ipcMain.handle('obsidian:image', (_e, noteAbsPath: string, ref: string) =>
    typeof noteAbsPath === 'string' && typeof ref === 'string' ? index.image(noteAbsPath, ref) : null
  )

  ipcMain.handle('obsidian:pickFolder', async () => {
    const w = win()
    const opts = { title: 'Vault-Ordner wählen', properties: ['openDirectory' as const] }
    const res = w ? await dialog.showOpenDialog(w, opts) : await dialog.showOpenDialog(opts)
    return res.canceled ? null : (res.filePaths[0] ?? null)
  })

  return () => index.close()
}
