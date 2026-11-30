import {
  calendarInfoFromGoogle,
  googleCalendarLocalId,
  type GoogleCalendarEntry,
  type GoogleResult
} from '../google'
import type { DataPatch, RemoteChange } from '../patch'
import type { AppData, CalendarInfo } from '../types'
import type { GoogleClient } from './client'
import type { GoogleSync } from './sync'

/**
 * What the UI's Google buttons do, shared by the desktop (IPC in main/google/ipc.ts)
 * and the Android app (renderer/mobile/host.ts).
 */

export interface GoogleStore {
  get(): AppData
  applyRemote(patch: DataPatch): RemoteChange | null
}

const isGoogle = (c: CalendarInfo): boolean => c.external?.provider === 'google'

/** errors become plain messages instead of exceptions */
export async function wrap<T>(fn: () => T | Promise<T>): Promise<GoogleResult<T>> {
  try {
    return { ok: true, value: await fn() }
  } catch (err) {
    console.error('[google]', err)
    return { ok: false, error: (err as Error).message }
  }
}

/** removes the given local calendars together with their events */
export function removeCalendarsPatch(data: AppData, calendarIds: string[]): DataPatch {
  const ids = new Set(calendarIds)
  return {
    calendars: { remove: calendarIds },
    events: { remove: data.events.filter((e) => ids.has(e.calendarId)).map((e) => e.id) }
  }
}

/** calendar info that changed at Google (name, access, reminders) for calendars already shown */
export function refreshCalendarsPatch(data: AppData, entries: Omit<GoogleCalendarEntry, 'enabled'>[]): DataPatch {
  const upsert: CalendarInfo[] = []
  for (const entry of entries) {
    const existing = data.calendars.find((c) => c.id === googleCalendarLocalId(entry.id))
    if (!existing) continue
    const next = calendarInfoFromGoogle({ ...entry, enabled: true }, existing)
    if (JSON.stringify(next) !== JSON.stringify(existing)) upsert.push(next)
  }
  return { calendars: { upsert } }
}

/** the user's Google calendars, marked whether they are shown in the app */
export async function listCalendars(store: GoogleStore, account: Pick<GoogleClient, 'listCalendars'>): Promise<GoogleCalendarEntry[]> {
  const entries = await account.listCalendars()
  store.applyRemote(refreshCalendarsPatch(store.get(), entries))
  const shown = new Set(store.get().calendars.map((c) => c.id))
  return entries.map((e) => ({ ...e, enabled: shown.has(googleCalendarLocalId(e.id)) }))
}

/** shows or hides one Google calendar; showing fetches its events from scratch */
export function setCalendarEnabled(store: GoogleStore, sync: GoogleSync, entry: GoogleCalendarEntry, enabled: boolean): boolean {
  const data = store.get()
  const id = googleCalendarLocalId(entry.id)
  if (enabled) {
    const existing = data.calendars.find((c) => c.id === id)
    store.applyRemote({ calendars: { upsert: [calendarInfoFromGoogle(entry, existing)] } })
    sync.forget(entry.id)
    void sync.syncNow()
  } else {
    store.applyRemote(removeCalendarsPatch(data, [id]))
    sync.forget(entry.id)
  }
  return true
}

/** after disconnecting: Google calendars and their events leave the app (they stay at Google) */
export function dropGoogleCalendars(store: GoogleStore, sync: GoogleSync): void {
  const data = store.get()
  const ids = data.calendars.filter(isGoogle).map((c) => c.id)
  if (ids.length) store.applyRemote(removeCalendarsPatch(data, ids))
  sync.reset()
}
