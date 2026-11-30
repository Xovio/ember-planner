import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync, copyFileSync } from 'fs'
import { join } from 'path'
import { normalizeData, type AppData } from '@shared/types'
import { DataCore } from '@shared/dataCore'

export type { StoreListener } from '@shared/dataCore'

/**
 * Simple JSON file repository. Kept behind this module so it can be
 * swapped for SQLite later without touching the rest of the app.
 */
export class DataStore extends DataCore {
  private writeTimer: NodeJS.Timeout | null = null
  private readonly file: string

  constructor() {
    const dir = app.getPath('userData')
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
    const file = join(dir, 'data.json')
    super(DataStore.read(file))
    this.file = file
  }

  protected override changed(): void {
    this.scheduleWrite()
  }

  private static read(file: string): AppData {
    if (!existsSync(file)) return normalizeData(null)
    try {
      return normalizeData(JSON.parse(readFileSync(file, 'utf8')))
    } catch (err) {
      // keep the broken file for manual recovery instead of overwriting it
      const backup = `${file}.broken-${Date.now()}`
      try {
        copyFileSync(file, backup)
      } catch {
        /* ignore */
      }
      console.error('Could not read data file, starting fresh. Backup:', backup, err)
      return normalizeData(null)
    }
  }

  private scheduleWrite(): void {
    if (this.writeTimer) clearTimeout(this.writeTimer)
    this.writeTimer = setTimeout(() => this.flush(), 300)
  }

  flush(): void {
    if (this.writeTimer) {
      clearTimeout(this.writeTimer)
      this.writeTimer = null
    }
    const tmp = `${this.file}.tmp`
    writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf8')
    renameSync(tmp, this.file)
  }

  get path(): string {
    return this.file
  }
}
