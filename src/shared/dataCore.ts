import {
  applyPatch,
  applyPatches,
  diffEvents,
  isEmptyDiff,
  isEmptyPatch,
  RemoteLog,
  type DataPatch,
  type EventDiff,
  type RemoteChange
} from './patch'
import { normalizeData, type AppData } from './types'

export interface StoreListener {
  /** the UI saved changes; `diff` lists the events it touched */
  onLocalChange?(diff: EventDiff, data: AppData): void
  /** a remote patch was applied and must reach the UI */
  onRemoteChange?(change: RemoteChange, data: AppData): void
  /** every save from the UI, with the data before and after it */
  onSave?(prev: AppData, next: AppData): void
}

/**
 * The referee between the UI and the syncs: holds the data, takes full snapshots from the UI
 * and patches from Google or other devices, and makes sure neither overwrites the other.
 * The desktop keeps it in the main process (main/store.ts, saved to data.json); the Android app
 * keeps it in the page (renderer/mobile/host.ts, saved to app storage).
 */
export class DataCore {
  protected data: AppData
  private readonly log = new RemoteLog()
  private readonly listeners = new Set<StoreListener>()

  constructor(data: AppData) {
    this.data = data
  }

  /** the data changed and should be saved soon */
  protected changed(): void {}

  get(): AppData {
    return this.data
  }

  /** last remote patch number; the UI echoes it back with every save */
  get seq(): number {
    return this.log.seq
  }

  subscribe(listener: StoreListener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  /**
   * Full snapshot from the UI. `baseSeq` is the last remote patch the UI had applied;
   * newer patches are replayed on top so remote changes are never lost.
   */
  set(next: AppData, baseSeq: number = this.log.seq): void {
    const merged = applyPatches(normalizeData(next), this.log.since(baseSeq))
    this.log.ack(baseSeq)
    const diff = diffEvents(this.data.events, merged.events)
    const prev = this.data
    this.data = merged
    this.changed()
    for (const l of this.listeners) l.onSave?.(prev, merged)
    if (!isEmptyDiff(diff)) for (const l of this.listeners) l.onLocalChange?.(diff, merged)
  }

  /** change from outside the UI (sync); broadcast to the UI as a numbered patch */
  applyRemote(patch: DataPatch): RemoteChange | null {
    if (isEmptyPatch(patch)) return null
    this.data = normalizeData(applyPatch(this.data, patch))
    const change = this.log.record(patch)
    this.changed()
    for (const l of this.listeners) l.onRemoteChange?.(change, this.data)
    return change
  }
}
